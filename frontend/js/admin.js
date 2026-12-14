
// ========================================
// RESUMEIQ - ADMIN PANEL
// ========================================

let templates = [];
let selectedTemplateFile = null;


// ========================================
// FILE SELECTION
// ========================================

const fileInput = document.getElementById("templateFile");
const fileNameDisplay = document.getElementById("templateFileName");

if (fileInput) {
    fileInput.addEventListener("change", function () {
        const file = this.files[0];

        if (!file) {
            selectedTemplateFile = null;

            if (fileNameDisplay) {
                fileNameDisplay.textContent = "No file selected";
            }

            return;
        }

        const allowedTypes = ["pdf", "docx"];
        const extension = file.name.split(".").pop().toLowerCase();

        if (!allowedTypes.includes(extension)) {
            alert("Only PDF and DOCX files are allowed.");
            this.value = "";
            selectedTemplateFile = null;

            if (fileNameDisplay) {
                fileNameDisplay.textContent = "No file selected";
            }

            return;
        }

        // Maximum file size: 10 MB
        if (file.size > 10 * 1024 * 1024) {
            alert("File size must be less than 10 MB.");
            this.value = "";
            selectedTemplateFile = null;

            if (fileNameDisplay) {
                fileNameDisplay.textContent = "No file selected";
            }

            return;
        }

        selectedTemplateFile = file;

        if (fileNameDisplay) {
            fileNameDisplay.textContent = file.name;
        }
    });
}


// ========================================
// ADD NEW TEMPLATE
// ========================================

const templateForm = document.getElementById("templateForm");

if (templateForm) {
    templateForm.addEventListener("submit", function (event) {
        event.preventDefault();

        const title = document.getElementById("templateTitle").value.trim();
        const category = document.getElementById("templateCategory").value;
        const description = document.getElementById("templateDescription").value.trim();

        const isTop = document.getElementById("isTopTemplate").checked;
        const isPublished = document.getElementById("isPublished").checked;

        if (!title || !category || !description) {
            alert("Please complete all template details.");
            return;
        }

        if (!selectedTemplateFile) {
            alert("Please select a template file.");
            return;
        }

        const newTemplate = {
            id: Date.now(),
            title: title,
            category: category,
            description: description,
            file: selectedTemplateFile,
            isTop: isTop,
            isPublished: isPublished
        };

        templates.push(newTemplate);

        renderTemplates();
        updateStatistics();

        templateForm.reset();

        selectedTemplateFile = null;

        if (fileNameDisplay) {
            fileNameDisplay.textContent = "No file selected";
        }

        alert("Template added successfully!");
    });
}


// ========================================
// DISPLAY TEMPLATES
// ========================================

function renderTemplates() {
    const templateList = document.getElementById("templateList");

    if (!templateList) return;

    templateList.innerHTML = "";

    if (templates.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "empty-templates";
        emptyMessage.textContent = "No templates added yet.";

        templateList.appendChild(emptyMessage);
        return;
    }

    templates.forEach(function (template) {

        const card = document.createElement("div");
        card.className = "template-admin-card";

        const title = document.createElement("h3");
        title.textContent = template.title;

        const category = document.createElement("p");
        category.textContent = "Category: " + template.category;

        const description = document.createElement("p");
        description.textContent = template.description;

        const fileDetails = document.createElement("p");
        fileDetails.textContent = "File: " + template.file.name;

        const status = document.createElement("p");
        status.textContent = template.isPublished
            ? "Status: Published"
            : "Status: Unpublished";

        const topStatus = document.createElement("p");
        topStatus.textContent = template.isTop
            ? "Top Template: Yes"
            : "Top Template: No";

        const actions = document.createElement("div");
        actions.className = "template-actions";


        // Download button
        const downloadButton = document.createElement("button");
        downloadButton.textContent = "Download";

        downloadButton.addEventListener("click", function () {
            const fileURL = URL.createObjectURL(template.file);

            const link = document.createElement("a");
            link.href = fileURL;
            link.download = template.file.name;

            document.body.appendChild(link);
            link.click();
            link.remove();

            URL.revokeObjectURL(fileURL);
        });


        // Top template button
        const topButton = document.createElement("button");
        topButton.textContent = template.isTop
            ? "Remove Top"
            : "Mark Top";

        topButton.addEventListener("click", function () {
            template.isTop = !template.isTop;

            renderTemplates();
            updateStatistics();
        });


        // Publish button
        const publishButton = document.createElement("button");
        publishButton.textContent = template.isPublished
            ? "Unpublish"
            : "Publish";

        publishButton.addEventListener("click", function () {
            template.isPublished = !template.isPublished;

            renderTemplates();
            updateStatistics();
        });


        // Delete button
        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function () {
            const confirmed = confirm(
                "Are you sure you want to delete this template?"
            );

            if (!confirmed) return;

            templates = templates.filter(function (item) {
                return item.id !== template.id;
            });

            renderTemplates();
            updateStatistics();
        });


        actions.appendChild(downloadButton);
        actions.appendChild(topButton);
        actions.appendChild(publishButton);
        actions.appendChild(deleteButton);

        card.appendChild(title);
        card.appendChild(category);
        card.appendChild(description);
        card.appendChild(fileDetails);
        card.appendChild(status);
        card.appendChild(topStatus);
        card.appendChild(actions);

        templateList.appendChild(card);
    });
}


// ========================================
// UPDATE ADMIN STATISTICS
// ========================================

function updateStatistics() {
    const totalTemplates = document.getElementById("totalTemplates");
    const topTemplates = document.getElementById("topTemplates");
    const publishedTemplates = document.getElementById("publishedTemplates");

    if (totalTemplates) {
        totalTemplates.textContent = templates.length;
    }

    if (topTemplates) {
        topTemplates.textContent = templates.filter(function (template) {
            return template.isTop;
        }).length;
    }

    if (publishedTemplates) {
        publishedTemplates.textContent = templates.filter(function (template) {
            return template.isPublished;
        }).length;
    }
}


// Initial display
renderTemplates();
updateStatistics();
