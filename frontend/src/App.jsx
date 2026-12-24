import { useEffect, useState } from "react";
import axios from "axios";
import { io } from "socket.io-client";
import "./App.css";
import Login from "./components/Login";

const API_URL = "http://localhost:5000";

function App() {
  const [equipment, setEquipment] = useState([]);

  const [form, setForm] = useState({
    name: "",
    type: "",
    status: "Available"
  });

  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  // Fetch equipment from backend
  const fetchEquipment = async () => {
    try {
      const response = await axios.get(
        `${API_URL}/equipment`
      );

      setEquipment(response.data);
      setError("");
    } catch (error) {
      console.error(error);
      setError("Failed to load equipment.");
    }
  };

  useEffect(() => {
  const socket = io("http://localhost:5000", {
    transports: ["websocket", "polling"]
  });

  socket.on("connect", () => {
    console.log("✅ Connected to Socket.IO:", socket.id);
    fetchEquipment();
  });

  socket.on("equipmentUpdated", () => {
    console.log("🔄 Equipment update received");
    fetchEquipment();
  });

  socket.on("connect_error", (error) => {
    console.error("❌ Connection failed:", error.message);
  });

  socket.on("disconnect", (reason) => {
    console.log("Socket disconnected:", reason);
  });

  return () => {
    socket.disconnect();
  };
}, []);
  // Handle form input
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // Add or update equipment
  const handleSubmit = async (e) => {
  e.preventDefault();
  setError("");

  try {
    if (editingId !== null) {
      console.log("Updating equipment ID:", editingId);

      await axios.put(
        `${API_URL}/equipment/${editingId}`,
        form
      );
    } else {
      await axios.post(
        `${API_URL}/equipment`,
        form
      );
    }

    setForm({
      name: "",
      type: "",
      status: "Available"
    });

    setEditingId(null);
    await fetchEquipment();

  } catch (error) {
    console.error(
      "Save failed:",
      error.response?.data || error.message
    );

    setError(
      error.response?.data?.error || "Failed to save equipment"
    );
  }
};
  // Edit equipment
  const handleEdit = (item) => {
  console.log("Editing equipment:", item);

  setEditingId(item.id);

  setForm({
    name: item.name,
    type: item.type,
    status: item.status
  });

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
};

  // Delete equipment
  const handleDelete = async (id) => {
  if (!window.confirm("Are you sure you want to delete this item?")) {
    return;
  }

  try {
    const response = await axios.delete(
      `${API_URL}/equipment/${id}`
    );

    console.log("Delete successful:", response.data);

    await fetchEquipment();

  } catch (error) {
    console.error(
      "Delete failed:",
      error.response?.data || error.message
    );

    setError(
      error.response?.data?.error || "Failed to delete equipment"
    );
  }
};

  return (
    <div className="container">

      <header className="header">
        <h1>Equipment Tracking System</h1>
        <p>Manage and monitor your equipment</p>
      </header>

      {/* Dashboard Statistics */}
      <div className="stats">

        <div className="stat-card">
          <h3>Total Equipment</h3>
          <h2>{equipment.length}</h2>
        </div>

        <div className="stat-card available">
          <h3>Available</h3>
          <h2>
            {
              equipment.filter(
                (item) => item.status === "Available"
              ).length
            }
          </h2>
        </div>

        <div className="stat-card in-use">
          <h3>In Use</h3>
          <h2>
            {
              equipment.filter(
                (item) => item.status === "In Use"
              ).length
            }
          </h2>
        </div>

        <div className="stat-card maintenance">
          <h3>Maintenance</h3>
          <h2>
            {
              equipment.filter(
                (item) => item.status === "Maintenance"
              ).length
            }
          </h2>
        </div>

      </div>

      {/* Equipment Form */}
      <div className="form-section">

        <h2>
          {editingId !== null
            ? "Edit Equipment"
            : "Add New Equipment"}
        </h2>

        <form onSubmit={handleSubmit}>

          <input
            type="text"
            name="name"
            placeholder="Equipment Name"
            value={form.name}
            onChange={handleChange}
            required
          />

          <input
            type="text"
            name="type"
            placeholder="Equipment Type"
            value={form.type}
            onChange={handleChange}
            required
          />

          <select
            name="status"
            value={form.status}
            onChange={handleChange}
          >
            <option value="Available">
              Available
            </option>

            <option value="In Use">
              In Use
            </option>

            <option value="Maintenance">
              Maintenance
            </option>
          </select>

          <button type="submit">
            {editingId !== null
              ? "Update Equipment"
              : "Add Equipment"}
          </button>

          {editingId !== null && (
            <button
              type="button"
              className="cancel-btn"
              onClick={() => {
                setEditingId(null);
                setForm({
                  name: "",
                  type: "",
                  status: "Available"
                });
              }}
            >
              Cancel
            </button>
          )}

        </form>

      </div>

      {error && <p className="error" role="alert">{error}</p>}

      {/* Equipment Table */}
      <div className="table-section">

        <h2>Equipment List</h2>

        <div className="table-wrapper">
          <table>

            <thead>
              <tr>
                <th>ID</th>
                <th>Equipment Name</th>
                <th>Type</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {equipment.length === 0 ? (
                <tr>
                  <td colSpan="5">
                    No equipment found.
                  </td>
                </tr>
              ) : (
                equipment.map((item) => (

                  <tr key={item.id}>

                    <td>{item.id}</td>

                    <td>{item.name}</td>

                    <td>{item.type}</td>

                    <td>
                      <span
                        className={`status ${item.status
                          .toLowerCase()
                          .replace(/\s+/g, "-")}`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>

                      <button
                        className="edit-btn"
                        onClick={() => handleEdit(item)}
                      >
                        Edit
                      </button>

                      <button
                        className="delete-btn"
                        onClick={() => handleDelete(item.id)}
                      >
                        Delete
                      </button>

                    </td>

                  </tr>

                ))
              )}

            </tbody>

          </table>
        </div>

      </div>

    </div>
  );
}

export default App;