<?php
include '../database/db.php';
$email = isset($_POST['email']) ? $_POST['email'] : '';
$password = isset($_POST['password']) ? $_POST['password'] : '';

if (empty($email) || empty($password)) {
    echo "Email and password are required.";
    $conn->close();
    exit;
}

$stmt = $conn->prepare("SELECT * FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();

$result = $stmt->get_result();
if ($result->num_rows > 0) {
    $user = $result->fetch_assoc();

    if (password_verify($password, $user['password'])) {
        echo "Login Successful!";
        // header("Location: dashboard.php");
    } else {
        echo "Incorrect Password!";
    }
} else {
    echo "User not found!";
}

$stmt->close();
$conn->close();
?>