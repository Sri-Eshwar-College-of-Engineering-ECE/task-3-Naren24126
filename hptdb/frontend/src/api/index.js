import axios from "axios";

const BASE = "http://localhost:5000/api";

const api = axios.create({ baseURL: BASE });

// Separate instance for mutating requests that need credentials + CSRF
const mutApi = axios.create({ baseURL: BASE, withCredentials: true });

let csrfToken = null;
const getCsrfToken = async () => {
  if (csrfToken) return csrfToken;
  const { data } = await axios.get(`${BASE}/csrf-token`, { withCredentials: true });
  csrfToken = data.csrfToken;
  return csrfToken;
};

mutApi.interceptors.request.use(async (config) => {
  config.headers["x-csrf-token"] = await getCsrfToken();
  return config;
});

mutApi.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 403) csrfToken = null;
    return Promise.reject(err);
  }
);

export const getStats = () => api.get("/analytics/stats");
export const getIndexStats = () => api.get("/analytics/indexes");
export const getQueryPerformance = () => api.get("/analytics/query-performance");

export const getTransactions = (params) => api.get("/transactions", { params });
export const createTransaction = (data) => mutApi.post("/transactions", data);
export const rollbackTransaction = (id) => mutApi.post(`/transactions/${id}/rollback`);
export const bulkInsert = (count) => mutApi.post("/transactions/bulk/insert", { count });

export const getAccounts = () => api.get("/accounts");
export const createAccount = (data) => mutApi.post("/accounts", data);
export const seedAccounts = () => mutApi.post("/accounts/seed/init");

export default api;
