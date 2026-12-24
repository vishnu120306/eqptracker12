
import React, { useState, useEffect, useCallback } from "react";
import { io } from "socket.io-client";

const API_URL = "http://localhost:5000";

function App() {
  const [equipment, setEquipment] = useState([]);
  const [name, setName] = useState("");
  const [type, setType] = useState("Laptop");
  const [status, setStatus] = useState("Available");
  const [message, setMessage] = useState("");
  const [connected, setConnected] = useState(false);

  // Fetch equipment from backend
  const fetchEquipment = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/equipment`);

      if (!response.ok) {
        throw new Error("Failed to fetch equipment");
      }

      const data = await response.json();
      setEquipment(data);
    } catch (error) {
      setMessage("Cannot connect to backend");
      console.error(error);
    }
  }, []);

  // Socket.IO connection and live updates
  useEffect(() => {
    const socket = io(API_URL, {
      transports: ["websocket", "polling"],
      reconnection: true
    });

    socket.on("connect", () => {
      console.log("Socket connected:", socket.id);
      setConnected(true);
      fetchEquipment();
    });

    socket.on("disconnect", () => {
      console.log("Socket disconnected");
      setConnected(false);
    });

    socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error.message);
      setConnected(false);
    });

    // Refresh list whenever another client changes equipment
    socket.on("equipmentAdded", fetchEquipment);
    socket.on("equipmentUpdated", fetchEquipment);
    socket.on("equipmentDeleted", fetchEquipment);

    fetchEquipment();

    return () => {
      socket.off("equipmentAdded", fetchEquipment);
      socket.off("equipmentUpdated", fetchEquipment);
      socket.off("equipmentDeleted", fetchEquipment);
      socket.disconnect();
    };
  }, [fetchEquipment]);

  // Add equipment
  const addEquipment = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const response = await fetch(`${API_URL}/equipment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ name, type, status })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save equipment");
      }

      setName("");
      setType("Laptop");
      setStatus("Available");
      setMessage("Equipment added successfully!");

      await fetchEquipment();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Update equipment status
  const updateStatus = async (item, newStatus) => {
    try {
      const response = await fetch(
        `${API_URL}/equipment/${item.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: item.name,
            type: item.type,
            status: newStatus
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Update failed");
      }

      await fetchEquipment();
    } catch (error) {
      setMessage(error.message);
    }
  };

  // Delete equipment
  const deleteEquipment = async (id) => {
    if (!window.confirm("Delete this equipment?")) return;

    try {
      const response = await fetch(`${API_URL}/equipment/${id}`, {
        method: "DELETE"
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Delete failed");
      }

      await fetchEquipment();
      setMessage("Equipment deleted successfully!");
    } catch (error) {
      setMessage(error.message);
    }
  };

  const available = equipment.filter(
    (item) => item.status === "Available"
  ).length;

  const inUse = equipment.filter(
    (item) => item.status === "In Use"
  ).length;

  const maintenance = equipment.filter(
    (item) => item.status === "Maintenance"
  ).length;

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <h1 style={styles.heading}>Equipment Tracking System</h1>
        <p style={styles.subtitle}>Manage and monitor your equipment</p>

        <p style={{ color: connected ? "green" : "red" }}>
          ● {connected ? "Live connection connected" : "Live connection disconnected"}
        </p>

        <div style={styles.stats}>
          <div style={styles.card}>
            <h3>Total Equipment</h3>
            <h2>{equipment.length}</h2>
          </div>

          <div style={styles.card}>
            <h3>Available</h3>
            <h2>{available}</h2>
          </div>

          <div style={styles.card}>
            <h3>In Use</h3>
            <h2>{inUse}</h2>
          </div>

          <div style={styles.card}>
            <h3>Maintenance</h3>
            <h2>{maintenance}</h2>
          </div>
        </div>

        <div style={styles.panel}>
          <h2>Add New Equipment</h2>

          <form onSubmit={addEquipment} style={styles.form}>
            <input
              style={styles.input}
              type="text"
              placeholder="Equipment name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <select
              style={styles.input}
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option>Laptop</option>
              <option>Mobile</option>
              <option>Desktop</option>
              <option>Printer</option>
              <option>Monitor</option>
              <option>Other</option>
            </select>

            <select
              style={styles.input}
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option>Available</option>
              <option>In Use</option>
              <option>Maintenance</option>
            </select>

            <button style={styles.button} type="submit">
              Add Equipment
            </button>
          </form>

          {message && <p>{message}</p>}
        </div>

        <div style={styles.panel}>
          <h2>Equipment List</h2>

          <div style={{ overflowX: "auto" }}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.cell}>ID</th>
                  <th style={styles.cell}>Equipment Name</th>
                  <th style={styles.cell}>Type</th>
                  <th style={styles.cell}>Status</th>
                  <th style={styles.cell}>Actions</th>
                </tr>
              </thead>

              <tbody>
                {equipment.length === 0 ? (
                  <tr>
                    <td style={styles.cell} colSpan="5">
                      No equipment found.
                    </td>
                  </tr>
                ) : (
                  equipment.map((item) => (
                    <tr key={item.id}>
                      <td style={styles.cell}>{item.id}</td>
                      <td style={styles.cell}>{item.name}</td>
                      <td style={styles.cell}>{item.type}</td>

                      <td style={styles.cell}>
                        <select
                          value={item.status}
                          onChange={(e) =>
                            updateStatus(item, e.target.value)
                          }
                        >
                          <option>Available</option>
                          <option>In Use</option>
                          <option>Maintenance</option>
                        </select>
                      </td>

                      <td style={styles.cell}>
                        <button
                          style={styles.deleteButton}
                          onClick={() => deleteEquipment(item.id)}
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
    </div>
  );
}

const styles = {
  page: {
    background: "#f1f5f9",
    minHeight: "100vh",
    padding: "30px",
    fontFamily: "Arial"
  },
  container: {
    maxWidth: "1100px",
    margin: "auto"
  },
  heading: {
    color: "#1e40af"
  },
  subtitle: {
    color: "#64748b"
  },
  stats: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "15px",
    margin: "25px 0"
  },
  card: {
    background: "white",
    padding: "20px",
    borderRadius: "10px",
    boxShadow: "0 2px 5px rgba(0,0,0,0.05)"
  },
  panel: {
    background: "white",
    padding: "25px",
    borderRadius: "10px",
    marginBottom: "25px"
  },
  form: {
    display: "flex",
    flexWrap: "wrap",
    gap: "12px"
  },
  input: {
    padding: "12px",
    border: "1px solid #cbd5e1",
    borderRadius: "6px",
    flex: "1",
    minWidth: "140px"
  },
  button: {
    background: "#2563eb",
    color: "white",
    padding: "12px 20px",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer"
  },
  deleteButton: {
    background: "#dc2626",
    color: "white",
    padding: "8px 12px",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer"
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    textAlign: "left"
  },
  cell: {
    padding: "12px",
    borderBottom: "1px solid #e2e8f0"
  }
};

export default App;
