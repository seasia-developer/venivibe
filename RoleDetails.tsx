import React, { useEffect, useState } from "react";
import CustomBreadCrumb from "../../components/atom/breadCrumb/CustomBreadCrumb";
import CustomButton from "../../components/atom/button/CustomButton";
import { iconDeleteRed } from "../../assets/Icons";
import { useLocation, useNavigate } from "react-router-dom";
import { RolesPermissionsService } from "../../services/rolesPermissionsService/RolesPermissionsService";
import Loader from "../../components/atom/loader/Loader";
import ModalCustom from "../../components/modal/ModalCustom";
import { iconDeleteRolesPermissisons } from "./iconsRolesPermissions";
import { getToast } from "../../components/atom/toastify/Toastify";
import ImageInitials from "../../components/atom/images/ImageInitials";

/**
 * RoleDetails Component
 *
 * This component displays detailed information about a specific role.
 * It includes:
 * - Basic role information (name, description).
 * - A list of permissions assigned to this role.
 * - A list of employees currently assigned to this role.
 * - Functionality to delete the role itself.
 * - Functionality to remove (unassign) specific employees from the role.
 */
const RoleDetails: React.FC = () => {
  const location = useLocation();
  // Extract roleId from state passed via navigation
  const { roleId } = location.state || {};

  const navigate = useNavigate();

  // Local state for role data and modal controls
  const [roleData, setRoleData] = useState<any>(null);
  const [isDeleteRoleModalOpen, setIsDeleteRoleModalOpen] = useState(false);
  const [isDeleteEmployeeModalOpen, setIsDeleteEmployeeModalOpen] =
    useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(
    null
  );

  // Destructure API methods
  const {
    getSingleRolesDetailsApi,
    getSingleRolesDetailsLoading,
    deleteRolePermissionAssigneeEmployeeApi,
    deleteRolePermissionLoading,
    deleteRolePermissionApi,
  }: any = RolesPermissionsService();

  // Unified loader state
  const loader = getSingleRolesDetailsLoading || deleteRolePermissionLoading;

  /**
   * Fetch details for the current role ID.
   */
  const getDetails = () => {
    if (roleId) {
      getSingleRolesDetailsApi(roleId)
        .then((data: any) => {
          setRoleData(data?.data);
        })
        .catch(() => {});
    }
  };

  // Initial fetch
  useEffect(() => {
    if (roleId) {
      getDetails();
    }
  }, [roleId]);

  /**
   * Handle the deletion of the entire role.
   * If successful, redirects the user back to the Roles Listing page.
   */
  const handleDeleteRole = async () => {
    if (!roleId) return;

    const data = await deleteRolePermissionApi(roleId);

    if (data?.success) {
      getToast("success", data?.message || "Success");
      setIsDeleteRoleModalOpen(false);

      navigate("/roles-permissions"); // Redirect after successful deletion
    } else {
      getToast("error", data?.message || "Error deleting role");
      setIsDeleteRoleModalOpen(false);
    }
  };

  /**
   * Handle the removal (unassignment) of a specific employee from the role.
   * Refreshes the details page upon success.
   */
  const handleDeleteEmployee = async () => {
    if (!selectedEmployeeId) return;

    const data = await deleteRolePermissionAssigneeEmployeeApi(
      selectedEmployeeId
    );

    if (data?.success) {
      getToast("success", data?.message || "Employee unassigned successfully");
      setIsDeleteEmployeeModalOpen(false);
      setSelectedEmployeeId(null);
      getDetails(); // Refresh the data to reflect the removal
    } else {
      getToast("error", data?.message || "Error unassigning employee");
      setIsDeleteEmployeeModalOpen(false);
      setSelectedEmployeeId(null);
    }
  };

  // Safe accessors for role data
  const role_details = roleData?.role_details ?? {};
  const assigned_employees = roleData?.assigned_employees ?? [];
  const total_assigned = roleData?.total_assigned ?? 0;

  return (
    <>
      {loader && <Loader />}
      <div className="w-full">
        <CustomBreadCrumb
          eventArr={["Dashboard", "Roles & Permissions", `Roles Details`]}
        />

        <div className="container mx-auto">
          <div className="w-full px-3 py-9">
            <div className="bg-white rounded-12 p-6 flex flex-col gap-y-4">
              {/* Heading */}
              <div className="w-full">
                <h2 className="text-base font-medium md:leading-[28px] text-black">
                  Role Details
                </h2>
              </div>

              {/* Basic Role Information Box */}
              <div className="w-full p-5 border border-[#ebebeb] rounded-12 bg-[#F8F8F8]">
                <h2 className="text-lg font-medium text-black">
                  {role_details?.name || "-"}
                </h2>
                <p className="text-sm leading-[22px] text-[#637381]">
                  {role_details?.description || "No description provided"}
                </p>
              </div>

              {/* Permissions List Section */}
              <div className="w-full border border-[#ebebeb] rounded-12 p-3 flex flex-col gap-y-4">
                <div className="w-full px-2">
                  <h2 className="text-base font-medium text-black">
                    Permissions
                  </h2>
                  <p className="text-xs leading-[12px] text-[#787878]">
                    {roleData?.permission_assigned} Permissions Assigned
                  </p>
                </div>

                <div className="w-full flex items-center justify-start flex-wrap gap-y-4">
                  {Array?.isArray(role_details?.permissions) &&
                    role_details?.permissions?.length > 0 &&
                    role_details?.permissions?.map((perm: any) => (
                      // Filter out permissions that are strictly false/false if needed,
                      // otherwise render all configured permissions.
                      <div
                        key={perm.name}
                        className="w-full sm:w-1/2 md:w-1/3 px-2"
                      >
                        <div className="w-full rounded-12 flex items-center justify-between p-6 border border-[#EBEBEB] bg-white">
                          <div className="w-auto">
                            <h4 className="text-sm text-black font-medium">
                              {perm?.name || "-"}
                            </h4>
                          </div>

                          <div className="w-auto flex items-center gap-x-2">
                            {/* View Badge */}
                            {perm?.view && (
                              <span className="inline-flex items-center justify-center px-2 py-0.5 border border-[#1DBF73] rounded-full text-xs text-[#1DBF73] bg-[#1DBF730A]">
                                View
                              </span>
                            )}
                            {/* Modify Badge */}
                            {perm?.modify && (
                              <span className="inline-flex items-center justify-center px-2 py-0.5 border border-[#002A44] rounded-full text-xs text-[#002A44] bg-[#002A440A]">
                                Modify
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Assigned Employees Section */}
              <div className="w-full border border-[#ebebeb] rounded-12 p-3 flex flex-col gap-y-4">
                <div className="w-full flex items-center justify-between px-2">
                  <div className="w-auto">
                    <h2 className="text-base font-medium text-black">
                      Assigned Employees
                    </h2>
                    <p className="text-xs leading-[12px] text-[#787878]">
                      {total_assigned} Employees Assigned
                    </p>
                  </div>

                  {/* Assign New Employee Button */}
                  <div className="w-auto">
                    <CustomButton
                      type="button"
                      color="transparent"
                      name="Assign To Employee"
                      action={() => {
                        navigate("/roles-permissions/assign-role", {
                          state: { roleId: role_details?.id },
                        });
                      }}
                    />
                  </div>
                </div>

                <div className="w-full flex items-center justify-start flex-wrap gap-y-4">
                  {Array?.isArray(assigned_employees) &&
                    assigned_employees?.length > 0 &&
                    assigned_employees?.map((emp) => (
                      <div
                        key={emp.id}
                        className="w-full sm:w-1/2 md:w-1/3  px-2"
                      >
                        <div className="w-full rounded-12 flex items-center justify-between p-6 border border-[#EBEBEB] bg-white">
                          <div className="w-auto flex items-center gap-x-2.5">
                            <ImageInitials
                              imageUrl={emp.profile_pic}
                              alt={emp.name}
                              name={emp.name}
                              className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                            />

                            <div className="flex flex-col">
                              <h4 className="text-base text-black md:leading-[28px] font-semibold">
                                {emp.name}
                              </h4>
                              <p className="text-base md:leading-[28px] text-[#637381]">
                                {emp.email}
                              </p>
                            </div>
                          </div>

                          <div className="w-auto">
                            {/* Unassign Button */}
                            <CustomButton
                              type="button"
                              buttonClass="bg-transparent focus:ring-0 enabled:hover:bg-transparent"
                              icon={iconDeleteRed}
                              action={() => {
                                setSelectedEmployeeId(emp.id);
                                setIsDeleteEmployeeModalOpen(true);
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Footer Actions (Delete/Edit Role) */}
              <div className="w-full flex items-center justify-end gap-4">
                <div className="w-auto">
                  <CustomButton
                    type="button"
                    color="transparent"
                    name="Delete Role"
                    action={() => {
                      setIsDeleteRoleModalOpen(true);
                    }}
                    buttonClass="text-[#FE6D6D] border-[#FE6D6D] focus:border-[#FE6D6D]"
                  />
                </div>

                <div className="w-auto">
                  <CustomButton
                    type="button"
                    color="primary"
                    name="Edit Role"
                    action={() => {
                      navigate("/roles-permissions/edit-role", {
                        state: { roleId: role_details?.id },
                      });
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Role Confirmation Modal */}
      <ModalCustom
        isOpen={isDeleteRoleModalOpen}
        onClose={() => {
          setIsDeleteRoleModalOpen(false);
        }}
        maxWidth="md"
        children={
          <>
            <div className="w-full flex flex-col gap-y-4">
              <div className="w-full flex items-center justify-center">
                <span>{iconDeleteRolesPermissisons} </span>
              </div>
              <div className="w-full flex items-center justify-center">
                <h2 className="text-2xl leading-[36px] text-[#0C0C0C] font-semibold">
                  Delete Role
                </h2>
              </div>

              <div className="w-full flex flex-col  items-center justify-center">
                <p className="text-base leading-[24px] text-[#343434] text-center">
                  Are you sure you want to delete the role{" "}
                  <span className="font-semibold">{role_details?.name}</span>?
                </p>{" "}
                <p className="text-base leading-[24px] text-[#F23F32] text-center">
                  This will unassign it from {total_assigned} employees.
                </p>
              </div>
            </div>
          </>
        }
        cancelButtonText="Close"
        onCancel={() => {
          setIsDeleteRoleModalOpen(false);
        }}
        submitButtonText="Delete"
        onSubmit={handleDeleteRole}
      />

      {/* Delete Employee Assignment Modal */}
      <ModalCustom
        isOpen={isDeleteEmployeeModalOpen}
        onClose={() => {
          setIsDeleteEmployeeModalOpen(false);
          setSelectedEmployeeId(null);
        }}
        maxWidth="md"
        children={
          <>
            <div className="w-full flex flex-col gap-y-4">
              <div className="w-full flex items-center justify-center">
                <span>{iconDeleteRolesPermissisons} </span>
              </div>
              <div className="w-full flex items-center justify-center">
                <h2 className="text-2xl leading-[36px] text-[#0C0C0C] font-semibold">
                  Unassign Employee
                </h2>
              </div>

              <div className="w-full flex flex-col items-center justify-center">
                <p className="text-base leading-[24px] text-[#343434] text-center">
                  Are you sure you want to unassign this employee from the{" "}
                  {role_details?.name} role?
                </p>
              </div>
            </div>
          </>
        }
        cancelButtonText="Close"
        onCancel={() => {
          setIsDeleteEmployeeModalOpen(false);
          setSelectedEmployeeId(null);
        }}
        submitButtonText="Unassign"
        onSubmit={handleDeleteEmployee}
      />
    </>
  );
};

export default RoleDetails;
