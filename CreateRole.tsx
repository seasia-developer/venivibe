import React, { useEffect, useState } from "react";
import { Formik, Form, ErrorMessage } from "formik";
import * as Yup from "yup";
import CustomBreadCrumb from "../../components/atom/breadCrumb/CustomBreadCrumb";
import InputFeild from "../../components/atom/inputFeild/InputFeild";
import TextareaField from "../../components/atom/textAreaInputField/TextAreaInputField";
import CustomToggleSwitch from "../../components/atom/customToggleSwitch/CustomToggleSwitch";
import CustomButton from "../../components/atom/button/CustomButton";
import { useLocation, useNavigate } from "react-router-dom";
import { RolesPermissionsService } from "../../services/rolesPermissionsService/RolesPermissionsService";
import Loader from "../../components/atom/loader/Loader";
import toast from "react-hot-toast";

// Interface defining the structure of a single permission item
interface Permission {
  name: string;
  view: boolean;
  modify: boolean;
  viewInfo?: string; // Information tooltip text for view permission
  modifyInfo?: string; // Information tooltip text for modify permission
}

// Interface for the Formik form values
interface FormValues {
  name: string;
  description: string;
  permissions: Permission[];
}

/**
 * CreateRole Component
 *
 * This component is used for both creating a new role and editing an existing one.
 * It determines the mode (Create vs Edit) based on the presence of `roleId` in the navigation state.
 *
 * Key features:
 * - Dynamic permission list fetching.
 * - Form validation using Yup.
 * - Dependency logic for permissions (e.g., enabling Modify automatically enables View).
 * - Submit handler for both Create and Update API calls.
 */
const CreateRole: React.FC = () => {
  const location = useLocation();
  // Retrieve roleId from navigation state to determine if we are in "Edit" mode
  const { roleId } = location.state || {};

  const navigate = useNavigate();

  // Destructure API methods from the service
  const {
    createRolePermissionsApi,
    createRolePermissionsLoading,
    getPermissionsListDetailsApi,
    getPermissionsListDetailsLoading,
    getSingleRolesDetailsApi,
    editRolePermissionsApi,
    editRolePermissionsLoading,
  }: any = RolesPermissionsService();

  // Unified loader state
  const loader =
    getPermissionsListDetailsLoading ||
    createRolePermissionsLoading ||
    editRolePermissionsLoading;

  const organizer_id = localStorage.getItem("organizer_id");
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [initialValues, setInitialValues] = useState<FormValues>({
    name: "",
    description: "",
    permissions: [],
  });

  // Validation schema using Yup
  const validationSchema = Yup.object({
    name: Yup.string()
      .required("Role name is required")
      .trim()
      .matches(/^[A-Za-z\s]+$/, "Only alphabets are allowed")
      .min(2, "Role name must be at least 2 characters")
      .max(50, "Role name cannot exceed 50 characters"),

    description: Yup.string().max(
      100,
      "Description cannot exceed 100 characters"
    ),
    // Validate that at least one permission (either view or modify) is selected
    permissions: Yup.array()
      .of(
        Yup.object().shape({
          name: Yup.string().required(),
          view: Yup.boolean(),
          modify: Yup.boolean(),
        })
      )
      .test(
        "at-least-one-permission",
        "At least one permission must be selected",
        function (permissions: any) {
          if (!permissions || permissions.length === 0) return false;
          return permissions.some(
            (permission: Permission) => permission.view || permission.modify
          );
        }
      ),
  });

  /**
   * Fetch the list of available permissions from the backend.
   * If creating a new role, this initializes the form with all permissions disabled.
   */
  const getPermissionsDetails = async () => {
    try {
      const data = await getPermissionsListDetailsApi();
      if (data?.data?.permissions) {
        const permissionsList = data.data.permissions;
        setPermissions(permissionsList);

        // Initialize form with default permissions if not editing (Create Mode)
        if (!roleId) {
          setInitialValues({
            name: "",
            description: "",
            permissions: permissionsList.map((perm: any) => ({
              name: perm.name,
              view: false,
              modify: false,
              viewInfo: perm.view_description || "", // Helper text for view
              modifyInfo: perm.modify_description || "", // Helper text for modify
            })),
          });
        }
      }
    } catch (error) {
      console.error("Error fetching permissions:", error);
    }
  };

  /**
   * Fetch details of an existing role for Edit Mode.
   * Maps the existing role's permissions to the form state.
   */
  const getRoleDetails = async () => {
    if (!roleId) return;

    try {
      const data = await getSingleRolesDetailsApi(roleId);
      if (data?.data?.role_details) {
        const role = data.data.role_details;

        // Map available permissions to the role's current settings
        const rolePermissions = permissions.map((perm: any) => {
          const rolePerm = role.permissions.find(
            (p: any) => p.name === perm.name
          );
          return {
            name: perm.name,
            view: rolePerm?.view || false,
            modify: rolePerm?.modify || false,
            viewInfo: perm.view_description || "",
            modifyInfo: perm.modify_description || "",
          };
        });

        setInitialValues({
          name: role.name,
          description: role.description,
          permissions: rolePermissions,
        });
      }
    } catch (error) {
      console.error("Error fetching role details:", error);
    }
  };

  // Initial fetch of permissions
  useEffect(() => {
    getPermissionsDetails();
  }, []);

  // Fetch role details once permissions are loaded (if in Edit Mode)
  useEffect(() => {
    if (roleId && permissions.length > 0) {
      getRoleDetails();
    }
  }, [roleId, permissions]);

  /**
   * Handle form submission.
   * Distinguishes between Create and Edit operations based on `roleId`.
   */
  const handleSubmit = async (values: FormValues) => {
    try {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim(),
        permissions: values.permissions.map(({ name, view, modify }) => ({
          name,
          view,
          modify,
        })),
      };

      if (roleId) {
        // Edit existing role
        const data = await editRolePermissionsApi(payload, roleId);

        if (data?.success) {
          toast.success(data?.message || "Role updated successfully");
          navigate("/roles-permissions/assign-role", {
            state: { roleId },
          });
        } else {
          toast.error(data?.message || "Failed to update role");
        }
      } else {
        // Create new role
        const data = await createRolePermissionsApi(payload, organizer_id);

        if (data?.success) {
          const roleId = data?.data?.role?.id;
          toast.success("Role created successfully");
          navigate("/roles-permissions/assign-role", {
            state: { roleId },
          });
        } else {
          toast.error(data?.message || "Failed to create role");
        }
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("An unexpected error occurred");
    }
  };

  /**
   * Handle View Access Toggle
   * If View access is disabled, Modify access is also automatically disabled.
   */
  const handleViewAccessChange = (
    index: number,
    checked: boolean,
    setFieldValue: any
  ) => {
    setFieldValue(`permissions.${index}.view`, checked);
    if (!checked) {
      setFieldValue(`permissions.${index}.modify`, false);
    }
  };

  /**
   * Handle Modify Access Toggle
   * If Modify access is enabled, View access is automatically enabled.
   */
  const handleModifyAccessChange = (
    index: number,
    checked: boolean,
    setFieldValue: any
  ) => {
    setFieldValue(`permissions.${index}.modify`, checked);
    if (checked) {
      setFieldValue(`permissions.${index}.view`, true);
    }
  };

  // Helper to get tooltip info for permissions
  const getPermissionInfo = (
    permission: Permission,
    type: "view" | "modify"
  ) => {
    if (type === "view") {
      return permission.viewInfo || `View access for ${permission.name}`;
    } else {
      return permission.modifyInfo || `Modify access for ${permission.name}`;
    }
  };

  return (
    <>
      {loader && <Loader />}
      <div className="w-full">
        <CustomBreadCrumb
          eventArr={[
            "Dashboard",
            "Roles & Permissions",
            roleId ? "Edit Role" : "Create New Role",
          ]}
        />
        <div className="w-full h-full">
          <div className="container mx-auto">
            <div className="w-full px-3 py-9">
              <Formik
                initialValues={initialValues}
                validationSchema={validationSchema}
                onSubmit={handleSubmit}
                enableReinitialize={true}
              >
                {({ values, setFieldValue, isSubmitting }) => (
                  <Form className="w-full bg-white p-6 rounded-12 h-auto flex flex-col gap-y-4">
                    {/* Role Information Section */}
                    <div className="w-full rounded-12 border border-[#ebebeb] px-6 py-4 flex flex-col gap-y-4">
                      <div className="w-full">
                        <h2 className="text-base font-medium md:leading-[28px] text-black">
                          Role Information
                        </h2>
                      </div>

                      {/* Role Name Input */}
                      <div className="w-full">
                        <InputFeild
                          type="text"
                          labelValue="Role Name"
                          isRequiredField={true}
                          placeHolder="Role Name"
                          inputClass="min-h-[52px] bg-[#F8F8F8] px-4 py-2 rounded-8 text-black font-medium text-sm leading-[24px]"
                          color={"transparent"}
                          value={values.name}
                          change={(e: React.ChangeEvent<HTMLInputElement>) =>
                            setFieldValue("name", e.target.value)
                          }
                        />
                        <ErrorMessage
                          name="name"
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>

                      {/* Description Input */}
                      <div className="w-full">
                        <TextareaField
                          labelValue="Description (Optional)"
                          placeholder="Enter Role Description"
                          minHeight="117px"
                          value={values.description}
                          onChange={(
                            e: React.ChangeEvent<HTMLTextAreaElement>
                          ) => setFieldValue("description", e.target.value)}
                        />
                        <ErrorMessage
                          name="description"
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />

                        {/* Live Character Counter */}
                        <div className="w-full text-end mt-1.5">
                          <span
                            className={`text-xs ${
                              values.description.length > 100
                                ? "text-red-500"
                                : "text-[#637381]"
                            }`}
                          >
                            {values.description.length}/100
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Permissions Section */}
                    <div className="w-full rounded-12 border border-[#ebebeb] px-4 py-4 flex flex-col gap-y-4">
                      <div className="w-full px-2">
                        <h2 className="text-base font-medium md:leading-[28px] text-black">
                          Permissions
                        </h2>
                        <p className="text-[#787878] text-xs leading-[16px]">
                          Configure access levels for each module
                        </p>
                        <ErrorMessage
                          name="permissions"
                          component="div"
                          className="text-red-500 text-xs mt-1"
                        />
                      </div>

                      <div className="w-full flex items-stretch justify-start flex-wrap gap-y-4">
                        {values?.permissions?.map((permission, index) => (
                          <div
                            key={permission.name}
                            className="w-full sm:w-1/2 md:w-1/3  px-2"
                          >
                            <div className="w-full flex flex-col h-full">
                              {/* Card Header for Permission Group */}
                              <div className="w-full h-auto px-6 py-4 flex items-center justify-between bg-[#EFF9FF] rounded-t-12 gap-4">
                                <div className="w-auto">
                                  <h3 className="text-base md:leading-[28px] font-semibold text-[#0c0c0c]">
                                    {permission.name}
                                  </h3>
                                </div>
                              </div>

                              {/* Card Body - Toggles */}
                              <div className="w-full h-full px-6 py-4 border border-[#ebebeb] rounded-b-12 flex flex-col gap-y-4">
                                {/* View Access Toggle */}
                                <div className="w-full">
                                  <CustomToggleSwitch
                                    label="View Access"
                                    labelspaceClass="w-full justify-between"
                                    infoText={getPermissionInfo(
                                      permission,
                                      "view"
                                    )}
                                    checked={permission.view}
                                    onChange={(checked: boolean) =>
                                      handleViewAccessChange(
                                        index,
                                        checked,
                                        setFieldValue
                                      )
                                    }
                                  />
                                </div>

                                {/* Modify Access Toggle */}
                                <div className="w-full">
                                  <CustomToggleSwitch
                                    label="Modify Access"
                                    labelspaceClass="w-full justify-between"
                                    infoText={getPermissionInfo(
                                      permission,
                                      "modify"
                                    )}
                                    checked={permission.modify}
                                    onChange={(checked: boolean) =>
                                      handleModifyAccessChange(
                                        index,
                                        checked,
                                        setFieldValue
                                      )
                                    }
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Footer Buttons */}
                    <div className="w-full flex items-center justify-end gap-4">
                      <div className="w-auto">
                        <CustomButton
                          type="button"
                          color="gray_1"
                          name="Cancel"
                          action={() =>
                            navigate("/roles-permissions", { replace: true })
                          }
                          disabled={isSubmitting}
                        />
                      </div>

                      <div className="w-auto">
                        <CustomButton
                          type="submit"
                          color="primary"
                          name={roleId ? "Update Role" : "Create Role"}
                          disabled={isSubmitting}
                        />
                      </div>
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CreateRole;
