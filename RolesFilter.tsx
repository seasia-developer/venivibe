import SingleSelect from "../../components/atom/singleSelect/SingleSelect";

// Interface for RolesFilter props
interface RolesFilterProps {
  // Temporary filter state to hold selections before applying
  tempFilterParams: {
    role_type: string | null;
    user_count: string | null;
    permission_type: string | null;
  };
  // Setter for temporary filter state
  setTempFilterParams: (params: any) => void;
  // Options for Role Type dropdown
  roleTypeOptions: Array<{ value: string; label: string }>;
  // Options for User Count dropdown
  userCountOptions: Array<any>;
  // Options for Permission Type dropdown
  permissionTypeOptions: Array<{ value: string; label: string }>;
}

/**
 * RolesFilter Component
 *
 * This component renders the filter options for the Roles & Permissions listing.
 * It uses a temporary state (`tempFilterParams`) to allow users to select multiple filters
 * before applying them all at once.
 */
export default function RolesFilter({
  tempFilterParams,
  setTempFilterParams,
  roleTypeOptions,
  userCountOptions,
  permissionTypeOptions,
}: RolesFilterProps) {
  return (
    <>
      <div className="w-full flex flex-col gap-y-5">
        {/* Role Type Filter */}
        <div className="w-full">
          <SingleSelect
            labelClass="mb-2.5"
            labelValue="Role Type"
            selectClass="border border-[rgba(0,50,164,0.2)] rounded-16"
            options={roleTypeOptions}
            placeholder="Select Role Type"
            value={tempFilterParams.role_type}
            onChange={(value) => {
              setTempFilterParams((prev: any) => ({
                ...prev,
                role_type: value,
              }));
            }}
          />
        </div>

        {/* User Count Filter */}
        <div className="w-full">
          <SingleSelect
            labelClass="mb-2.5"
            labelValue="Number of users"
            selectClass="border border-[rgba(0,50,164,0.2)] rounded-16"
            options={userCountOptions}
            placeholder="Number of Users"
            value={tempFilterParams.user_count}
            onChange={(value) => {
              setTempFilterParams((prev: any) => ({
                ...prev,
                user_count: value,
              }));
            }}
          />
        </div>

        {/* Permission Type Filter */}
        <div className="w-full">
          <SingleSelect
            labelClass="mb-2.5"
            labelValue="Permission Type"
            selectClass="border border-[rgba(0,50,164,0.2)] rounded-16"
            options={permissionTypeOptions}
            placeholder="Select Permission Type"
            // Find the full option object based on the selected value
            value={
              permissionTypeOptions.find(
                (opt) => opt.value === tempFilterParams.permission_type
              ) || null
            }
            onChange={(option) => {
              setTempFilterParams((prev: any) => ({
                ...prev,
                permission_type: option?.value || null, // Store only the value
              }));
            }}
          />
        </div>
      </div>
    </>
  );
}
