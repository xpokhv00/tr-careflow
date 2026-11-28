import axios, { isAxiosError } from 'axios';
import type { AxiosResponse } from 'axios';
import { sessionStore } from './session';

const API_BASE_URL = '/api/v1';
const HTTP_UNAUTHORIZED = 401;

export const apiClient = axios.create({ baseURL: API_BASE_URL });

apiClient.interceptors.request.use((config) => {
  const session = sessionStore.get();
  if (session) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (isAxiosError(error) && error.response?.status === HTTP_UNAUTHORIZED) {
      sessionStore.clear();
    }
    return Promise.reject(error);
  }
);

export function getData<Data>(response: AxiosResponse<Data>): Data {
  return response.data;
}
