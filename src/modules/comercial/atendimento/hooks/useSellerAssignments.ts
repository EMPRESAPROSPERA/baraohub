// Placeholder hook
export const useSellerAssignments = () => {
  return {
    assignments: [],
    loading: false,
    error: null,
    myAssignment: null,
    canSeeAllInstances: false,
    getMyInstances: () => []
  };
};