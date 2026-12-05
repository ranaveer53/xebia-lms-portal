import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { learnerCredentialService } from "../services/api";

export function useGetLearnerCredentials(role = "") {
  return useQuery({
    queryKey: ["learnerCredentials", role],
    queryFn: () =>
      role
        ? learnerCredentialService.getUsers(role)
        : learnerCredentialService.getLearnerCredentials(),
  });
}

export function useCreateLearnerCredential() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => learnerCredentialService.createLearnerCredential(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["learnerCredentials"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => learnerCredentialService.updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["learnerCredentials"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });
}

export function useDeleteLearnerCredential() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => learnerCredentialService.deleteLearnerCredential(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["learnerCredentials"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });
}
