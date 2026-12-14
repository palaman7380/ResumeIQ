
// Check whether the user is logged in
const authToken = localStorage.getItem("authToken");

if (!authToken) {
    window.location.href = "index.html";
}

// Logout function
function logout() {
    localStorage.removeItem("authToken");
    window.location.href = "index.html";
}
