
import React, {
  createContext,
  useCallback,
  useMemo,
  useState,
  useEffect,
} from "react";
import axios from "axios";
import { toast } from "react-toastify";

export const AppContext = createContext(null);

const AppContextProvider = ({ children }) => {
  const url = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

  const [users, setUsers] = useState([]);
  const [paymentCards, setPaymentCards] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [trains, setTrains] = useState([]);
  const [loading, setLoading] = useState(false);

  const [token, setToken] = useState(() => {
    const t = localStorage.getItem("token");
    return t && t !== "undefined" ? t : "";
  });

  // axios instance with token interceptor
  const axiosInstance = useMemo(() => {
    const instance = axios.create({
      baseURL: url,
      headers: { "Content-Type": "application/json" },
    });

    instance.interceptors.request.use(
      (config) => {
        const t = localStorage.getItem("token");
        if (t && t !== "undefined") {
          config.headers.Authorization = `Bearer ${t}`;
        }
        return config;
      },
      (err) => Promise.reject(err)
    );

    return instance;
  }, [url]);

  const authHeaders = (authToken) => ({
    Authorization: authToken ? `Bearer ${authToken}` : "",
  });

  // =============== Helpers ==================
  const sanitizeUserPayload = (data) => {
    const payload = {};
    Object.entries(data || {}).forEach(([k, v]) => {
      if (v === undefined || v === null) return;
      if (typeof v === "string" && v.trim() === "") return;

      if (["age", "aadhaar", "phone"].includes(k)) {
        const numeric = String(v).replace(/\D/g, "");
        if (numeric === "") return;
        if (k === "phone") {
          payload[k] = numeric;
        } else {
          payload[k] = Number(numeric);
        }
      } else {
        payload[k] = v;
      }
    });
    return payload;
  };

  // =============== Fetch helpers ==================
  const fetchUsers = useCallback(
    async (tokenOverride) => {
      const authToken = tokenOverride ?? token;
      if (!authToken) return;
      try {
        const response = await axiosInstance.get(`/api/users`, {
          headers: authHeaders(authToken),
        });
        if (response.data.success) {
          setUsers(response.data.users || []);
        }
      } catch (error) {
        console.error("Failed to fetch users:", error.response?.data ?? error);
        if (error.response?.status !== 401) {
          toast.error("Failed to fetch users");
        }
      }
    },
    [token, axiosInstance]
  );

  const fetchPaymentCards = useCallback(
    async (tokenOverride) => {
      const authToken = tokenOverride ?? token;
      if (!authToken) return;
      try {
        const response = await axiosInstance.get(`/api/payment-cards`, {
          headers: authHeaders(authToken),
        });
        if (response.data.success) {
          setPaymentCards(response.data.cards || []);
        }
      } catch (error) {
        console.error(
          "Failed to fetch payment cards:",
          error.response?.data ?? error
        );
        if (error.response?.status !== 401) {
          toast.error("Failed to fetch payment cards");
        }
      }
    },
    [token, axiosInstance]
  );

  const fetchBookings = useCallback(
    async (tokenOverride) => {
      const authToken = tokenOverride ?? token;
      if (!authToken) return;
      try {
        const response = await axiosInstance.get(`/api/bookings`, {
          headers: authHeaders(authToken),
        });
        if (response.data.success) {
          setBookings(response.data.bookings || []);
        }
      } catch (error) {
        console.error(
          "Failed to fetch bookings:",
          error.response?.data ?? error
        );
        if (error.response?.status !== 401) {
          toast.error("Failed to fetch bookings");
        }
      }
    },
    [token, axiosInstance]
  );

  // =============== Initial restore on reload ==================
  useEffect(() => {
    if (!token) {
      setUsers([]);
      setPaymentCards([]);
      setBookings([]);
      setTrains([]);
      return;
    }
    (async () => {
      try {
        await Promise.all([
          fetchUsers(token),
          fetchPaymentCards(token),
          fetchBookings(token),
        ]);
      } catch (err) {
        console.error("Initial data fetch failed:", err);
      }
    })();
  }, [token, fetchUsers, fetchPaymentCards, fetchBookings]);

  // =============== Auth ==================
  const login = useCallback(
    async (email, password) => {
      try {
        setLoading(true);
        const response = await axiosInstance.post(`/api/auth/login`, {
          email,
          password,
        });
        if (response.data.success) {
          const newToken = response.data.token;
          setToken(newToken);
          localStorage.setItem("token", newToken);
          toast.success("Login successful!");

          await Promise.all([
            fetchUsers(newToken),
            fetchPaymentCards(newToken),
            fetchBookings(newToken),
          ]);
          return true;
        }
        return false;
      } catch (error) {
        console.error("Login failed:", error.response?.data ?? error);
        toast.error(error.response?.data?.message || "Login failed");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [axiosInstance, fetchUsers, fetchPaymentCards, fetchBookings]
  );

  const signup = useCallback(
    async (name, email, password) => {
      try {
        setLoading(true);
        const response = await axiosInstance.post(`/api/auth/signup`, {
          name,
          email,
          password,
        });
        if (response.data.success) {
          const newToken = response.data.token;
          setToken(newToken);
          localStorage.setItem("token", newToken);
          toast.success("Signup successful!");

          await Promise.all([
            fetchUsers(newToken),
            fetchPaymentCards(newToken),
            fetchBookings(newToken),
          ]);
          return true;
        }
        return false;
      } catch (error) {
        console.error("Signup failed:", error.response?.data ?? error);
        toast.error(error.response?.data?.message || "Signup failed");
        return false;
      } finally {
        setLoading(false);
      }
    },
    [axiosInstance, fetchUsers, fetchPaymentCards, fetchBookings]
  );

  const logout = useCallback(() => {
    setToken("");
    localStorage.removeItem("token");
    setUsers([]);
    setPaymentCards([]);
    setBookings([]);
    setTrains([]);
    toast.success("Logged out successfully!");
  }, []);

  // =============== Users CRUD ==================
  const addUser = useCallback(
    async (userData) => {
      if (!token) {
        toast.error("Not authenticated");
        return false;
      }
      const payload = sanitizeUserPayload(userData);
      const endpoint = `${url.replace(/\/$/, "")}/api/users`;

      try {
        const response = await axios.post(endpoint, payload, {
          headers: authHeaders(token),
        });

        if (response.data.success) {
          setUsers((prev) => [...prev, response.data.user]);
          toast.success("User added successfully!");
          return true;
        }
        if (response.data?.message) {
          toast.error(response.data.message);
        }
        return false;
      } catch (error) {
        const resp = error.response;
        console.error("Add user failed:", resp?.data ?? error);
        if (resp?.status === 400 && resp.data) {
          if (Array.isArray(resp.data.errors) && resp.data.errors.length > 0) {
            resp.data.errors.forEach((err) => {
              toast.error(`${err.field}: ${err.message}`);
            });
          } else if (resp.data.message) {
            toast.error(resp.data.message);
          } else {
            toast.error("Bad request while adding user");
          }
        } else if (resp?.data?.message) {
          toast.error(resp.data.message);
        } else {
          toast.error("Failed to add user");
        }
        return false;
      }
    },
    [token, url]
  );

  const updateUser = useCallback(
    async (userId, userData) => {
      if (!token) return false;
      try {
        const response = await axiosInstance.put(`/api/users/${userId}`, userData, {
          headers: authHeaders(token),
        });
        if (response.data.success) {
          setUsers((prev) =>
            prev.map((u) => (u._id === userId ? response.data.user : u))
          );
          toast.success("User updated successfully!");
          return true;
        }
        return false;
      } catch (error) {
        console.error("Update user failed:", error.response?.data ?? error);
        toast.error(error.response?.data?.message || "Failed to update user");
        return false;
      }
    },
    [token, axiosInstance]
  );

  const deleteUser = useCallback(
    async (userId) => {
      if (!token) return false;
      try {
        const response = await axiosInstance.delete(`/api/users/${userId}`, {
          headers: authHeaders(token),
        });
        if (response.data.success) {
          setUsers((prev) => prev.filter((u) => u._id !== userId));
          toast.success("User deleted successfully!");
          return true;
        }
        return false;
      } catch (error) {
        console.error("Delete user failed:", error.response?.data ?? error);
        toast.error(error.response?.data?.message || "Failed to delete user");
        return false;
      }
    },
    [token, axiosInstance]
  );

  // =============== Payment cards ==================
  const addPaymentCard = useCallback(
    async (cardData) => {
      if (!token) return false;
      try {
        const response = await axiosInstance.post(`/api/payment-cards`, cardData, {
          headers: authHeaders(token),
        });
        if (response.data.success) {
          setPaymentCards((prev) => [...prev, response.data.card]);
          toast.success("Payment card added successfully!");
          return true;
        }
        return false;
      } catch (error) {
        console.error("Add payment card failed:", error.response?.data ?? error);
        toast.error(error.response?.data?.message || "Failed to add payment card");
        return false;
      }
    },
    [token, axiosInstance]
  );

  const deletePaymentCard = useCallback(
    async (cardId) => {
      if (!token) return false;
      try {
        const response = await axiosInstance.delete(`/api/payment-cards/${cardId}`, {
          headers: authHeaders(token),
        });
        if (response.data.success) {
          setPaymentCards((prev) => prev.filter((c) => c._id !== cardId));
          toast.success("Payment card deleted successfully!");
          return true;
        }
        return false;
      } catch (error) {
        console.error(
          "Delete payment card failed:",
          error.response?.data ?? error
        );
        toast.error(error.response?.data?.message || "Failed to delete payment card");
        return false;
      }
    },
    [token, axiosInstance]
  );

  // =============== Train search & bookings ==================
  const searchTrains = useCallback(
    async (from, to, date) => {
      try {
        setLoading(true);
        const response = await axiosInstance.get(`/api/trains/search`, {
          params: { from, to, date },
          headers: authHeaders(token),
        });
        if (response.data.success) {
          setTrains(response.data.trains || []);
          return response.data.trains || [];
        }
        return [];
      } catch (error) {
        console.error("Search trains failed:", error.response?.data ?? error);
        toast.error(error.response?.data?.message || "Failed to search trains");
        return [];
      } finally {
        setLoading(false);
      }
    },
    [token, axiosInstance]
  );

  const bookTicket = useCallback(
    async (bookingData) => {
      if (!token) return null;
      try {
        setLoading(true);
        const response = await axiosInstance.post(`/api/bookings`, bookingData, {
          headers: authHeaders(token),
        });
        if (response.data.success) {
          setBookings((prev) => [...prev, response.data.booking]);
          toast.success("Ticket booked successfully!");
          return response.data.booking;
        }
        return null;
      } catch (error) {
        console.error("Book ticket failed:", error.response?.data ?? error);
        toast.error(error.response?.data?.message || "Failed to book ticket");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [token, axiosInstance]
  );

  const downloadTicket = useCallback(
    async (bookingId) => {
      if (!token) return;
      try {
        const response = await axiosInstance.get(
          `/api/bookings/${bookingId}/download`,
          {
            headers: authHeaders(token),
            responseType: "blob",
          }
        );
        const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement("a");
        link.href = blobUrl;
        link.setAttribute("download", `ticket-${bookingId}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(blobUrl);
        toast.success("Ticket downloaded successfully!");
      } catch (error) {
        console.error("Download ticket failed:", error.response?.data ?? error);
        toast.error("Failed to download ticket");
      }
    },
    [token, axiosInstance]
  );

  // =============== Context value ==================
  const contextValue = useMemo(
    () => ({
      url,
      token,
      setToken,
      users,
      paymentCards,
      bookings,
      trains,
      loading,
      login,
      signup,
      logout,
      fetchUsers,
      addUser,
      updateUser,
      deleteUser,
      fetchPaymentCards,
      addPaymentCard,
      deletePaymentCard,
      searchTrains,
      fetchBookings,
      bookTicket,
      downloadTicket,
      setTrains,
    }),
    [
      url,
      token,
      users,
      paymentCards,
      bookings,
      trains,
      loading,
      login,
      signup,
      logout,
      fetchUsers,
      addUser,
      updateUser,
      deleteUser,
      fetchPaymentCards,
      addPaymentCard,
      deletePaymentCard,
      searchTrains,
      fetchBookings,
      bookTicket,
      downloadTicket,
      setTrains,
    ]
  );

  return (
    <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>
  );
};

export default AppContextProvider;
