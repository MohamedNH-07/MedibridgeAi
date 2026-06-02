<?php
$conn = new mysqli("localhost", "root", "", "medibridgeai");
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

$fullname = $_POST['fullname'];
$email = $_POST['email'];
$phone = $_POST['phone'];
$password = $_POST['password'];
$confirm_password = $_POST['confirm_password'];

if ($password != $confirm_password) {
    die("Passwords do not match!");
}

$hashed_password = password_hash($password, PASSWORD_DEFAULT);

$stmt = $conn->prepare(
    "INSERT INTO users (fullname, email, phone, password)
     VALUES (?, ?, ?, ?)"
);

$stmt->bind_param("ssss", $fullname, $email, $phone, $hashed_password);

if ($stmt->execute()) {
    echo "Registration successful!";
    // header("Location: login.html");
} else {
    echo "Error: " . $stmt->error;
}

$stmt->close();
$conn->close();
?>