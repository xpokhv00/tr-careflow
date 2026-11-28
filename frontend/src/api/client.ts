import axios, { isAxiosError } from 'axios';
import type {
  AxiosError,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { getApiErrorLockHolder } from './apiError';
import { pacientEditLockStore } from './pacientEditLockStore';
import { sessionStore } from './session';

const API_BASE_URL = '/api/v1';
const HTTP_UNAUTHORIZED = 401;
const HTTP_LOCKED = 423;
const PACIENT_EDIT_TOKEN_HEADER = 'X-Patient-Edit-Token';
const EDIT_LOCK_PATH_SEGMENT = '/edit-lock/';
const WRITE_METHODS = ['post', 'put', 'patch', 'delete'];

export const apiClient = axios.create({ baseURL: API_BASE_URL });

apiClient.interceptors.request.use((config) => {
  const session = sessionStore.get();
  if (session) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  const editLock = pacientEditLockStore.get();
  if (editLock && isPacientWrite(config)) {
    config.headers.set(PACIENT_EDIT_TOKEN_HEADER, editLock.token);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (isAxiosError(error)) {
      handleErrorResponse(error);
    }
    return Promise.reject(error);
  }
);

export function getData<Data>(response: AxiosResponse<Data>): Data {
  return response.data;
}

function isPacientWrite({ method, url }: InternalAxiosRequestConfig): boolean {
  return (
    WRITE_METHODS.includes(method?.toLowerCase() ?? '') &&
    !url?.includes(EDIT_LOCK_PATH_SEGMENT)
  );
}

function handleErrorResponse(error: AxiosError): void {
  const status = error.response?.status;
  if (status === HTTP_UNAUTHORIZED) {
    sessionStore.clear();
    pacientEditLockStore.clear();
  }
  const editToken: unknown = error.config?.headers.get(
    PACIENT_EDIT_TOKEN_HEADER
  );
  if (status === HTTP_LOCKED && typeof editToken === 'string') {
    pacientEditLockStore.reportLost(editToken, getApiErrorLockHolder(error));
  }
}
