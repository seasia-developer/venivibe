import React, { useEffect, useMemo, useRef, useState } from "react";
import CustomBreadCrumb from "../../components/atom/breadCrumb/CustomBreadCrumb";
import AppBanner from "../../components/layout/AppBanner";
import {
  filterIconVertical,
  filterIconWhite,
  iconDeleteRed,
  iconEdit,
} from "../../assets/Icons";
import CustomButton from "../../components/atom/button/CustomButton";
import { useNavigate } from "react-router-dom";
import { PAGE_LIMIT } from "../../utils/Constant";
import InfiniteScroll from "react-infinite-scroll-component";
import Loader from "../../components/atom/loader/Loader";
import { RolesPermissionsService } from "../../services/rolesPermissionsService/RolesPermissionsService";
import ModalCustom from "../../components/modal/ModalCustom";
import { getToast } from "../../components/atom/toastify/Toastify";
import { iconDeleteRolesPermissisons } from "./iconsRolesPermissions";
import RolesFilter from "./RolesFilter";
import TooltipCustom from "../../components/atom/tooltip/TooltipCustom";

/**
 * RolesPermissionsListing Component
 *
 * This is the main dashboard page for Roles & Permissions.
 * It provides:
 * - A searchable and filterable list of roles.
 * - Infinite scrolling for pagination.
 * - Options to create, edit, and delete roles.
 * - Advanced filtering by user count, permission type, etc.
 */
const RolesPermissionsListing: React.FC = () => {
  const pageRef = useRef(1); // Tracks current page for infinite scroll
  const navigate = useNavigate();
  const organizer_id = localStorage.getItem("organizer_id");

  // API hooks
  const {
    getRolesPermissionsListApi,
    deleteRolePermissionApi,
    getRolesPermissionsListLoading,
    deleteRolePermissionLoading,
  }: any = RolesPermissionsService();

  const loader = getRolesPermissionsListLoading || deleteRolePermissionLoading;

  // State management
  const [showRolesFilter, setShowRolesFilter] = useState<boolean>(false);
  const [searchValue, setSearchValue] = useState("");
  const [rolesPermissionsList, setRolesPermissionsList] = useState<any[]>([]); // List of roles displayed
  const [hasMore, setHasMore] = useState(true); // For infinite scroll
  const [isDeleteRolePermission, setIsDeleteRolePermission] = useState(false); // Modal state
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null); // ID of role to delete
  const [deleteTableServiceData, setDeleteTableServiceData]: any = useState({});
  const [completeRolesPermissionsList, setCompleteRolesPermissionsList] =
    useState<any>([]); // For populating filter options

  // Applied filters
  const [filterParams, setFilterParams]: any = useState({
    user_count: null as number | null,
    permission_type: null as string | null,
    role_type: null as string | null,
  });

  // Temporary filters (in the modal before applying)
  const [tempFilterParams, setTempFilterParams]: any = useState({
    user_count: null as number | null,
    permission_type: null as string | null,
    role_type: null as string | null,
  });

  /**
   * Fetch the list of roles based on current page, search, and filters.
   * @param customFilters - Optional filters to override state (useful for immediate application)
   */
  const getRolesPermissionsList = async (customFilters = null) => {
    // Use custom filters if provided, otherwise use current filterParams
    const currentFilters = customFilters || filterParams;

    const params: any = {
      limit: PAGE_LIMIT,
      page: pageRef.current,
      search: searchValue || "",
    };

    // Only add user_count if it's not null and not the "All" option
    if (
      currentFilters.user_count !== null &&
      currentFilters.user_count?.value !== null
    ) {
      params.user_count = currentFilters.user_count.value;
    }

    // Only add permission_type if it exists and is not null
    if (
      currentFilters.permission_type &&
      currentFilters.permission_type !== null
    ) {
      params.permission_type = currentFilters.permission_type;
    }
    // Add role_type filter if selected
    if (currentFilters.role_type && currentFilters.role_type?.value !== null) {
      params.type = currentFilters.role_type.value;
    }

    try {
      const response = await getRolesPermissionsListApi(params, organizer_id);

      if (response?.data?.roles && Array.isArray(response?.data?.roles)) {
        if (response?.data?.roles?.length) {
          // Append new roles to existing list for infinite scroll
          setRolesPermissionsList((prev) => [...prev, ...response.data.roles]);
          pageRef.current += 1;

          const newTotalLength =
            rolesPermissionsList?.length + response?.data?.roles?.length;
          // Check if we've reached the total record count
          if (
            newTotalLength >= Number(response?.data?.pagination?.total_records)
          ) {
            setHasMore(false);
          }
        } else {
          setHasMore(false);
        }
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error("Error fetching employees:", error);
      setHasMore(false);
    }
  };

  /**
   * Reset pagination state.
   * Called when search or filters change.
   */
  const resetPagination = () => {
    setRolesPermissionsList([]); // Clear previous data
    setHasMore(true); // Reset infinite scroll state
    pageRef.current = 1; // Reset page to 1
  };

  // Debounced search effect
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      resetPagination();
      getRolesPermissionsList(filterParams);
    }, 500); // 500ms delay

    return () => clearTimeout(delayDebounceFn);
  }, [searchValue]);

  /**
   * Handle the deletion of a role.
   */
  const handleDelete = async () => {
    if (!selectedTableId) return;

    const data = await deleteRolePermissionApi(selectedTableId);

    if (data?.success) {
      getToast("success", data?.message || "Success");
      setIsDeleteRolePermission(false);
      setSelectedTableId(null);
      setDeleteTableServiceData({});

      // Reset list and re-fetch
      setRolesPermissionsList([]);
      setHasMore(true);
      pageRef.current = 1;
      // Use current filterParams after deletion
      getRolesPermissionsList(filterParams);
    } else {
      getToast("error", data?.message || "Error deleting role");
      setIsDeleteRolePermission(false);
      setSelectedTableId(null);
      setDeleteTableServiceData({});
      getRolesPermissionsList();
    }
  };

  // Clear all applied filters
  const handleClearAll = () => {
    setTempFilterParams({
      user_count: null,
      permission_type: null,
      role_type: null,
    });
  };

  /**
   * Apply filters selected in the modal.
   */
  const handleApply = () => {
    const newFilters = { ...tempFilterParams };
    setFilterParams(newFilters);
    resetPagination();
    // Pass the new filters directly to avoid state update delay
    getRolesPermissionsList(newFilters);
    setShowRolesFilter(false);
  };

  // Open filter modal and sync temp filters with current applied filters
  const openFilterModal = () => {
    setTempFilterParams({ ...filterParams });
    setShowRolesFilter(true);
  };

  // Close filter modal without applying changes
  const closeFilterModal = () => {
    setIsDeleteRolePermission(false);
    setDeleteTableServiceData({});

    setShowRolesFilter(false);
    // Reset temp filters to current applied filters (discard changes)
    setTempFilterParams({ ...filterParams });
  };

  // Filter options configuration
  const userCountOptions = [
    { label: "All", value: null },
    { label: "No Users", value: 0 },
    { label: "1-10 Users", value: 1 },
    { label: "11-50 Users", value: 2 },
    { label: "50+ Users", value: 3 },
  ];

  const permissionTypeOptions = [
    { label: "View Only", value: "view_only" },
    { label: "Modify Access", value: "modify_only" },
  ];

  // Calculate the number of active filters
  const activeFilterCount = [
    filterParams.user_count !== null,
    filterParams.permission_type !== null,
    filterParams.role_type !== null,
  ].filter(Boolean).length;

  /**
   * Filter Button Component
   * Displays filter icon and active count badge.
   */
  const FilterButton = () => (
    <div className="w-auto relative cursor-pointer">
      <div
        className={`w-full min-h-[44px] border-2 border-[#637381] shadow-filter px-4 py-2 rounded-12 ${
          activeFilterCount > 0 ? "bg-primary text-white" : ""
        }`}
        onClick={openFilterModal}
      >
        <div className="w-full flex items-center gap-x-2.5">
          <span>
            {activeFilterCount > 0 ? filterIconWhite : filterIconVertical}
          </span>
          <span
            className={`text-base md:leading-[28px] font-medium ${
              activeFilterCount > 0 ? "text-white" : "text-[#637381]"
            }`}
          >
            Filter
          </span>
        </div>
      </div>
      {activeFilterCount > 0 && (
        <div className="absolute -top-2 right-0 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
          {activeFilterCount}
        </div>
      )}
    </div>
  );

  /**
   * Fetch all roles to populate the "Role Type" filter dropdown.
   */
  const getAllRolesPermissionsList = () => {
    if (organizer_id) {
      getRolesPermissionsListApi({}, organizer_id).then((data: any) => {
        setCompleteRolesPermissionsList(data?.data?.roles);
      });
    }
  };

  useEffect(() => {
    getAllRolesPermissionsList();
  }, [organizer_id]);

  // Memoize role type options for the filter
  const roleTypeOptions = useMemo(() => {
    if (!Array.isArray(completeRolesPermissionsList)) return [];
    return completeRolesPermissionsList.map((item: any) => ({
      label: item.name || item.label || "", // pick correct field from API
      value: item.id || item.value || "", // pick correct field from API
    }));
  }, [completeRolesPermissionsList]);

  return (
    <>
      {loader && <Loader />}

      <div className="w-full">
        {/* Banner and Breadcrumb Section */}
        <div className="w-full">
          <CustomBreadCrumb eventArr={["Dashboard", `Roles & Permissions`]} />
          <AppBanner
            title="Roles & Permissions"
            description="Smart permission management for seamless operations."
            searchPlaceholder="Search by role name or employee..."
            searchValue={searchValue}
            setSearchValue={setSearchValue}
          />
        </div>

        {/* Main Content */}
        <div className="w-full flex">
          <div className="container mx-auto">
            <div className="w-full px-3 py-10">
              <div className="w-full bg-white p-6 rounded-12 h-auto flex flex-col gap-y-4">
                {/* Heading, Filter & Create Role Button */}
                <div className="w-full flex items-center justify-between flex-wrap gap-y-4">
                  <div className="w-full md:w-auto">
                    <h2 className="text-2xl font-semibold text-[#0C0C0C]">
                      Roles & Permissions
                    </h2>
                  </div>

                  <div className="w-full md:w-auto flex items-center gap-x-2">
                    <span
                    // className={`${rolesPermissionsList?.length === 0 ? "hidden" : ""}`}
                    >
                      <FilterButton />
                    </span>

                    <div className="flex-1 md:w-auto">
                      <CustomButton
                        type="button"
                        color="primary"
                        name="Create Role"
                        action={() => {
                          navigate("/roles-permissions/create-role");
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Roles Listing Grid with Infinite Scroll */}
                <div className="w-full rounded-12 border border-[#ebebeb] px-2 py-4">
                  <div className="w-full flex items-stretch justify-start flex-wrap">
                    <div
                      className="w-full overflow-y-auto show-scrollbar max-h-[90dvh] pb-4"
                      id="rolesPermissionsList"
                    >
                      {rolesPermissionsList?.length === 0 && hasMore ? (
                        <Loader />
                      ) : rolesPermissionsList?.length !== 0 ? (
                        <InfiniteScroll
                          dataLength={rolesPermissionsList.length}
                          next={() => getRolesPermissionsList()}
                          hasMore={hasMore}
                          scrollableTarget="rolesPermissionsList"
                          scrollThreshold={0.5}
                          style={{ overflow: "unset" }}
                          className="w-full flex flex-wrap items-stretch gap-y-4"
                          loader={hasMore && <Loader />}
                        >
                          {rolesPermissionsList?.map(
                            (userData: any, index: number) => (
                              <div
                                onClick={() => {
                                  navigate("/roles-permissions/role-details", {
                                    state: { roleId: userData?.id },
                                  });
                                }}
                                key={index}
                                className="w-full sm:w-1/2 md:w-1/3  px-2 cursor-pointer"
                              >
                                <div className="w-full flex flex-col h-full">
                                  {/* Card Header */}
                                  <div className="w-full h-auto px-6 py-4 flex items-center justify-between bg-[#EFF9FF] rounded-t-12 gap-4">
                                    <div className="w-auto">
                                      <h3 className="text-base md:leading-[28px] font-semibold text-[#ocococ] break-all line-clamp-2">
                                        {userData?.name || "-"}
                                      </h3>
                                      <p className="text-base text-[#637381] md:leading-[28px] line-clamp-2 break-all">
                                        {userData?.description || "-"}
                                      </p>
                                    </div>

                                    {/* Action Icons (Edit/Delete) */}
                                    <div className="w-auto flex items-center gap-x-4">
                                      <TooltipCustom
                                        content={"Edit"}
                                        children={
                                          <CustomButton
                                            type="button"
                                            icon={iconEdit}
                                            buttonClass="bg-transparent enabled:hover:bg-transparent focus:ring-0"
                                            action={(e) => {
                                              e.stopPropagation();

                                              navigate(
                                                "/roles-permissions/edit-role",
                                                {
                                                  state: {
                                                    roleId: userData?.id,
                                                  },
                                                }
                                              );
                                            }}
                                          />
                                        }
                                      ></TooltipCustom>

                                      <TooltipCustom
                                        content={"Delete"}
                                        children={
                                          <CustomButton
                                            type="button"
                                            icon={iconDeleteRed}
                                            buttonClass="bg-transparent enabled:hover:bg-transparent focus:ring-0"
                                            action={(e) => {
                                              e.stopPropagation();
                                              setDeleteTableServiceData(
                                                userData
                                              );
                                              setSelectedTableId(userData?.id);
                                              setIsDeleteRolePermission(true);
                                            }}
                                          />
                                        }
                                      ></TooltipCustom>
                                    </div>
                                  </div>

                                  {/* Card Body (Stats) */}
                                  <div className="w-full h-full px-6 py-4 border border-[#ebebeb] rounded-b-12 flex items-center justify-between">
                                    <div className="w-auto">
                                      <h5 className="text-xs text-[#637381] leading-[18px] font-medium">
                                        Assigned
                                      </h5>
                                      <h2 className="text-base text-[#ocococ] md:leading-[28px] font-medium">
                                        {userData?.assigned || "0"}
                                      </h2>
                                    </div>

                                    <div className="w-auto">
                                      <h5 className="text-xs text-[#637381] leading-[18px] font-medium">
                                        Permissions
                                      </h5>
                                      <h2 className="text-base text-[#ocococ] md:leading-[28px] font-medium">
                                        {userData?.permission || "0"}
                                      </h2>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )
                          )}
                        </InfiniteScroll>
                      ) : (
                        <p className="px-3 text-center">No data Found</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <ModalCustom
        isOpen={isDeleteRolePermission}
        onClose={() => {
          setIsDeleteRolePermission(false);
          setDeleteTableServiceData({});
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
                  <span className="font-semibold break-all line-clamp-2">
                    " {deleteTableServiceData?.name}" ?
                  </span>
                </p>{" "}
                {/* <p className="text-base leading-[24px] text-[#F23F32] text-center">
                  This will unassign it from {deleteTableServiceData?.assigned}{" "}
                  employees.
                </p> */}
                {deleteTableServiceData?.assigned > 0 && (
                  <p className="text-base leading-[24px] text-[#F23F32] text-center">
                    This will unassign it from{" "}
                    {deleteTableServiceData?.assigned} employees.
                  </p>
                )}
              </div>
            </div>
          </>
        }
        cancelButtonText="Close"
        onCancel={() => {
          closeFilterModal();
        }}
        submitButtonText="Delete"
        onSubmit={handleDelete}
      />

      {/* Roles Filter Modal */}
      <ModalCustom
        isOpen={showRolesFilter}
        title={
          <span
            className="inline-flex text-primary text-xs underline cursor-pointer"
            onClick={handleClearAll}
          >
            Clear All
          </span>
        }
        titleSecondary={
          <h6 className="text-[#02253D] font-medium text-sm leading-[22px]">
            Filters
          </h6>
        }
        onClose={() => {
          setShowRolesFilter(false);
        }}
        maxWidth="sm"
        children={
          <RolesFilter
            tempFilterParams={tempFilterParams}
            setTempFilterParams={setTempFilterParams}
            roleTypeOptions={roleTypeOptions}
            userCountOptions={userCountOptions}
            permissionTypeOptions={permissionTypeOptions}
          />
        }
        submitButtonText="Apply"
        onSubmit={handleApply}
      />
    </>
  );
};

export default RolesPermissionsListing;
