// ======================================
// RESUMEIQ CHAT ATTACHMENT
// ======================================

window.selectedChatResume = null;

// Display selected resume
window.showSelectedChatFile = function (input) {

    const file = input.files[0];

    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["pdf", "docx"].includes(extension)) {
        alert("Please select a PDF or DOCX file.");
        input.value = "";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        alert("File size must be below 10 MB.");
        input.value = "";
        return;
    }

    window.selectedChatResume = file;

    const preview = document.getElementById("resumeAttachmentPreview");
    const fileName = document.getElementById("attachmentFileName");

    if (preview && fileName) {
        fileName.textContent = "📄 " + file.name;
        preview.classList.remove("hidden");
    }

    console.log("Resume selected:", file.name);
};


// Remove selected resume
window.removeResumeAttachment = function () {

    const input = document.getElementById("chatResumeFile");
    const preview = document.getElementById("resumeAttachmentPreview");

    if (input) input.value = "";
    if (preview) preview.classList.add("hidden");

    window.selectedChatResume = null;

    console.log("Resume removed");
};


// Initialize file input
document.addEventListener("DOMContentLoaded", function () {

    const input = document.getElementById("chatResumeFile");

    if (!input) {
        console.error("Chat resume input not found.");
        return;
    }

    input.addEventListener("change", function () {
        window.showSelectedChatFile(this);
    });

    console.log("Chat attachment JavaScript loaded successfully.");
});