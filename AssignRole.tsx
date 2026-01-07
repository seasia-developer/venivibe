import { useLocation, useNavigate } from "react-router-dom";
import CustomBreadCrumb from "../../components/atom/breadCrumb/CustomBreadCrumb";
import CustomButton from "../../components/atom/button/CustomButton";
import CustomToggleSwitch from "../../components/atom/customToggleSwitch/CustomToggleSwitch";
import { RolesPermissionsService } from "../../services/rolesPermissionsService/RolesPermissionsService";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import ImageInitials from "../../components/atom/images/ImageInitials";
import Loader from "../../components/atom/loader/Loader";
import SearchBar from "../../components/atom/search/SearchShow";

// Interface for Employee data structure
interface Employee {
  id: string;
  name: string;
  profile_pic: string;
  email: string;
  position: string | null;
}

// Interface for API payload when assigning roles
interface AssignRolePayload {
  user_id: string[];
}

/**
 * AssignRole Component
 *
 * This component handles the assignment of a specific role to one or more employees.
 * It features:
 * - A list of employees to select from.
 * - Search functionality to filter employees.
 * - "Select All" toggle for bulk selection.
 * - Role assignment submission.
 */
const AssignRole: React.FC = () => {
  const location = useLocation();
  // Extract roleId passed from the previous screen (e.g., Roles Listing)
  const { roleId } = location.state || {};

  const navigate = useNavigate();

  // Get current organizer ID from local storage
  const organizer_id = localStorage.getItem("organizer_id");

  // Destructure API methods and loading states from the service hook
  const {
    getEmployeeListApi,
    getEmployeeListLoading,
    postAssignRoleApi,
    postAssignRoleLoading,
  }: any = RolesPermissionsService();

  // Unified loader state
  const loader = getEmployeeListLoading || postAssignRoleLoading;

  // Local state management
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [searchValue, setSearchValue] = useState("");
  const [selectAll, setSelectAll] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  /**
   * Fetch the list of employees eligible for role assignment.
   * Calls the API using the organizer ID and current role ID.
   */
  const getEmployeeListDetails = async () => {
    try {
      if (organizer_id) {
        const data = await getEmployeeListApi(organizer_id, roleId);
        if (data?.data && Array.isArray(data.data)) {
          setEmployees(data.data);
        }
      }
    } catch (error) {
      console.error("Error fetching employee list:", error);
      toast.error("Failed to fetch employee list");
    }
  };

  // Initial fetch on component mount
  useEffect(() => {
    if (organizer_id) {
      getEmployeeListDetails();
    }
  }, [organizer_id]);

  /**
   * Handle the toggling of a single employee's selection.
   * @param employeeId - The ID of the employee causing the event
   * @param isChecked - The new checked state
   */
  const handleEmployeeToggle = (employeeId: string, isChecked: boolean) => {
    if (isChecked) {
      setSelectedEmployees((prev) => [...prev, employeeId]);
    } else {
      setSelectedEmployees((prev) => prev.filter((id) => id !== employeeId));
      setSelectAll(false); // Uncheck "Select All" if any individual is unchecked
    }
  };

  /**
   * Handle the "Select All" global toggle.
   * @param isChecked - The new checked state for all visible employees
   */
  const handleSelectAll = (isChecked: boolean) => {
    setSelectAll(isChecked);
    if (isChecked) {
      // Select all currently filtered employees
      const allEmployeeIds = filteredEmployees.map((emp) => emp.id);
      setSelectedEmployees((prev) => {
        const newSelections = [...prev];
        allEmployeeIds.forEach((id) => {
          if (!newSelections.includes(id)) {
            newSelections.push(id);
          }
        });
        return newSelections;
      });
    } else {
      // Deselect all currently filtered employees
      const filteredIds = filteredEmployees.map((emp) => emp.id);
      setSelectedEmployees((prev) =>
        prev.filter((id) => !filteredIds.includes(id))
      );
    }
  };

  // Sync "Select All" state with individual selections
  useEffect(() => {
    if (employees.length > 0) {
      const allSelected = employees.length === selectedEmployees.length;
      setSelectAll(allSelected);
    }
  }, [selectedEmployees, employees]);

  /**
   * Submit the role assignment to the backend.
   */
  const handleAssignRole = async () => {
    if (selectedEmployees?.length === 0) {
      toast.error("Please select at least one employee to assign the role");
      return;
    }

    if (!roleId) {
      toast.error("Role ID is missing");
      return;
    }

    try {
      setIsSubmitting(true);
      const payload: AssignRolePayload = {
        user_id: selectedEmployees,
      };

      await postAssignRoleApi(roleId, payload).then((data: any) => {
        if (data?.success) {
          toast.success(data?.message || "Role assigned successfully");
          navigate("/roles-permissions", { replace: true });
        }
      });
    } catch (error) {
      console.error("Error assigning role:", error);
      toast.error("Failed to assign role. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Cancel action -> navigate back
  const handleCancel = () => {
    navigate("/roles-permissions", { replace: true });
  };

  // Utility to check if an employee is selected
  const isEmployeeSelected = (employeeId: string) => {
    return selectedEmployees.includes(employeeId);
  };

  // Guard clause: Redirect if roleId is missing
  useEffect(() => {
    if (!roleId) {
      navigate("/");
    }
  }, [roleId, navigate]);

  // Handle search input updates
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
  };

  // Memoized filtered list of employees based on search
  const filteredEmployees = useMemo(() => {
    if (!searchValue) return employees;

    const lowerCaseSearch = searchValue.toLowerCase();
    return employees.filter(
      (emp) =>
        emp.name?.toLowerCase().includes(lowerCaseSearch) ||
        emp.email?.toLowerCase().includes(lowerCaseSearch)
    );
  }, [employees, searchValue]);

  return (
    <>
      {loader && <Loader />}
      <div className="w-full">
        <CustomBreadCrumb
          eventArr={["Dashboard", "Roles & Permissions", "Assign Roles"]}
        />

        <div className="container mx-auto">
          <div className="w-full px-3 py-9">
            <div className="bg-white rounded-12 p-6 flex flex-col gap-y-4">
              {/* Heading */}
              <div className="w-full pb-5 border-b border-[#EBEBEB] flex items-center justify-between">
                <h2 className="text-base font-medium md:leading-[28px] text-black">
                  Assign Role
                </h2>

                <div className="w-full sm:w-auto md:w-[350px]">
                  <div className="w-full">
                    <SearchBar
                      search={searchValue}
                      handleInputChange={handleInputChange}
                      type={2}
                      placeholder="Search employees by name or email"
                    />
                  </div>
                </div>
              </div>

              {/* Show Select All + Search only if employees exist */}
              {employees.length > 0 && (
                <div className="w-full flex justify-between items-center">
                  <div className="w-auto">
                    <CustomToggleSwitch
                      label="Select all Available"
                      checked={selectAll}
                      onChange={handleSelectAll}
                      disabled={filteredEmployees?.length === 0}
                    />
                  </div>

                  <div className="w-auto text-sm text-[#637381]">
                    <span>
                      {" "}
                      {selectedEmployees.length} of {employees.length} selected
                    </span>
                  </div>
                </div>
              )}

              {/* Employees List */}
              <div className="w-full border border-[#ebebeb] rounded-12 p-3 flex flex-col gap-y-4">
                {filteredEmployees.length === 0 ? (
                  <div className="w-full text-center py-8 text-[#637381]">
                    No employees found
                  </div>
                ) : (
                  <div className="w-full flex items-center justify-start flex-wrap gap-y-4">
                    {filteredEmployees.map((emp: any, index) => (
                      <div
                        key={emp.id || index}
                        className="w-full sm:w-1/2 md:w-1/2 2xl:w-1/4 px-2"
                      >
                        <div
                          className={`w-full rounded-12 flex items-center h-full justify-between p-5 border transition-all duration-200 ${
                            isEmployeeSelected(emp.id)
                              ? "border-primary bg-blue-50"
                              : "border-[#EBEBEB] bg-white"
                          }`}
                        >
                          <div className="flex-1 flex items-center px-1">
                            <div className="w-full flex items-center gap-x-2.5">
                              <ImageInitials
                                imageUrl={emp?.profile_pic}
                                alt={emp?.profile_pic}
                                name={emp?.profile_pic}
                                className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                              />

                              <div className="flex flex-col">
                                <h4 className="text-base text-black md:leading-[28px] font-semibold">
                                  {emp.name || "Unknown"}
                                </h4>
                                <p className="w-full text-base md:leading-[28px] text-[#637381] line-clamp-2 break-all">
                                  {emp.email || "No email"}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="w-auto flex items-center justify-center gap-x-2 px-1">
                            <div className="w-auto">
                              <span
                                className={`inline-flex items-center justify-center px-2 py-0.5 border rounded-full text-xs
    ${
      emp?.status === "Active"
        ? "border-green-600 text-green-600"
        : "border-red-600 text-red-600"
    }`}
                              >
                                {emp?.status}
                              </span>
                            </div>
                            <CustomToggleSwitch
                              checked={isEmployeeSelected(emp.id)}
                              onChange={(checked) =>
                                handleEmployeeToggle(emp.id, checked)
                              }
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              {employees.length > 0 ? (
                <div className="w-full flex items-center justify-end gap-4">
                  <div className="w-auto">
                    <CustomButton
                      type="button"
                      color="gray_1"
                      name="Cancel"
                      action={handleCancel}
                      disabled={isSubmitting || postAssignRoleLoading}
                    />
                  </div>

                  <div className="w-auto">
                    <CustomButton
                      type="button"
                      color="primary"
                      name={
                        isSubmitting || postAssignRoleLoading
                          ? "Assigning..."
                          : `Assign Role${
                              selectedEmployees.length > 0
                                ? ` (${selectedEmployees.length})`
                                : ""
                            }`
                      }
                      action={handleAssignRole}
                      disabled={isSubmitting || postAssignRoleLoading}
                    />
                  </div>
                </div>
              ) : (
                <div className="w-full flex items-center justify-end gap-4">
                  <div className="w-auto">
                    <CustomButton
                      type="button"
                      color="gray_1"
                      name="Back"
                      action={() => {
                        navigate("/roles-permissions", { replace: true });
                      }}
                    />
                  </div>

                  <div className="w-auto">
                    <CustomButton
                      type="button"
                      color="primary"
                      name="Create Employee"
                      action={() => {
                        navigate("/employee-accounts/create-new-employee");
                      }}
                      disabled={isSubmitting || postAssignRoleLoading}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AssignRole;
