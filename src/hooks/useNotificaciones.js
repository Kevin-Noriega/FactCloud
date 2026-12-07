import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axiosClient from "../api/axiosClient";
import { useSignalR } from "../contexts/SignalRContext";
import { useAuth } from "./useAuth";

// Obtener todas las notificaciones (con SignalR)
export const useNotificaciones = () => {
  const { isConnected } = useSignalR();
  const { usuario, loading, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: ["notificaciones"],
    queryFn: async () => {
      const { data } = await axiosClient.get("/notificaciones");
      return data;
    },
    refetchInterval: isConnected ? false : 30000,
    enabled: !loading && !!usuario && isAuthenticated,
    retry: false,
  });
};

// Obtener cantidad de notificaciones no leídas
export const useNotificacionesNoLeidas = () => {
  const { isConnected } = useSignalR();
  const { usuario, loading, isAuthenticated } = useAuth();

  return useQuery({
    queryKey: ["notificaciones-no-leidas"],
    queryFn: async () => {
      const { data } = await axiosClient.get("/notificaciones/NoLeidas");
      return data;
    },
    refetchInterval: isConnected ? false : 15000,
    enabled: !loading && !!usuario && isAuthenticated,
    retry: false,
  });
};

export const useMarcarComoLeida = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificacionId) => {
      const { data } = await axiosClient.put(
        `/notificaciones/${notificacionId}/Leer`,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notificaciones"] });
      queryClient.invalidateQueries({ queryKey: ["notificaciones-no-leidas"] });
    },
  });
};

export const useMarcarTodasLeidas = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const { data } = await axiosClient.put("/notificaciones/LeerTodas");
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notificaciones"] });
      queryClient.invalidateQueries({ queryKey: ["notificaciones-no-leidas"] });
    },
  });
};

export const useEliminarNotificacion = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificacionId) => {
      const { data } = await axiosClient.delete(
        `/notificaciones/${notificacionId}`,
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notificaciones"] });
      queryClient.invalidateQueries({ queryKey: ["notificaciones-no-leidas"] });
    },
  });
};
