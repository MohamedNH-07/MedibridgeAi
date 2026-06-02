<?php
include '../database/db.php';// Include the database connection file
$email = isset($_POST['email']) ? $_POST['email'] : '';// Get email and password from POST request, with basic validation
$password = isset($_POST['password']) ? $_POST['password'] : '';

if (empty($email) || empty($password)) {// Check if email and password are provided
    echo "Email and password are required.";// Close the database connection and exit if validation fails
    $conn->close();
    exit;
}
$stmt = $conn->prepare("SELECT * FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();// Get the result and verify the password

$result = $stmt->get_result();// Check if a user with the provided email exists
if ($result->num_rows > 0) {// User found, now verify the password
    $user = $result->fetch_assoc();

    if (password_verify($password, $user['password'])) {
        echo "Login Successful!";// You can start a session and store user information here
        header("Location: index.html");// Redirect to the dashboard or home page after successful login
    } else {
        echo "Incorrect Password!";// Password does not match
    }
} else {
    echo "User not found!";// No user with the provided email exists
}

$stmt->close();
$conn->close();
?>