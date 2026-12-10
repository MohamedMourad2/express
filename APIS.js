const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const FILE_PATH = path.join(__dirname, "users.json");

app.use(express.json());


function readUsers() {
  if (!fs.existsSync(FILE_PATH)) return [];
  const data = fs.readFileSync(FILE_PATH, "utf-8");
  return data.trim() ? JSON.parse(data) : [];
}

function writeUsers(users) {
  fs.writeFileSync(FILE_PATH, JSON.stringify(users, null, 2));
}

app.post("/user", (req, res) => {
  const { name, age, email } = req.body || {};

  if (!name || age === undefined || !email) {
    return res.status(400).json({ message: "name, age and email are required." });
  }

  const users = readUsers();

  if (users.some((user) => user.email === email)) {
    return res.status(409).json({ message: "Email already exists." });
  }

  const id = users.length ? Math.max(...users.map((user) => user.id)) + 1 : 1;
  users.push({ id, name, age, email });
  writeUsers(users);

  res.status(201).json({ message: "User added successfully." });
});


app.patch("/user/:id", (req, res) => {
  const users = readUsers();
  const user = users.find((user) => user.id === Number(req.params.id));

  if (!user) {
    return res.status(404).json({ message: "User ID not found." });
  }

  const body = req.body || {};
  const fields = ["name", "age", "email"].filter((field) => body[field] !== undefined);

  if (!fields.length) {
    return res.status(400).json({ message: "Send name, age or email to update." });
  }

  if (body.email && users.some((u) => u.email === body.email && u.id !== user.id)) {
    return res.status(409).json({ message: "Email already exists." });
  }

  fields.forEach((field) => (user[field] = body[field]));
  writeUsers(users);

  res.json({ message: `User ${fields.join(", ")} updated successfully.` });
});

app.delete("/user{/:id}", (req, res) => {
  const id = Number(req.params.id ?? req.body?.id);
  const users = readUsers();
  const index = users.findIndex((user) => user.id === id);

  if (index === -1) {
    return res.status(404).json({ message: "User ID not found." });
  }

  users.splice(index, 1);
  writeUsers(users);

  res.json({ message: "User deleted successfully." });
});

app.get("/user/getByName", (req, res) => {
  const { name } = req.query;
  const user = readUsers().find(
    (user) => user.name.toLowerCase() === String(name).toLowerCase()
  );

  if (!user) {
    return res.status(404).json({ message: "User name not found." });
  }

  res.json(user);
});

app.get("/user", (req, res) => {
  res.json(readUsers());
});


app.get("/user/filter", (req, res) => {
  const minAge = Number(req.query.minAge);

  if (req.query.minAge === undefined || Number.isNaN(minAge)) {
    return res.status(400).json({ message: "minAge must be a number." });
  }

  const result = readUsers().filter((user) => user.age >= minAge);

  if (!result.length) {
    return res.status(404).json({ message: "no user found" });
  }

  res.json(result);
});

app.get("/user/:id", (req, res) => {
  const user = readUsers().find((user) => user.id === Number(req.params.id));

  if (!user) {
    return res.status(404).json({ message: "User not found." });
  }

  res.json(user);
});

app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ message: err.message });
});

app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));