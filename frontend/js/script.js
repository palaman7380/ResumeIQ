
/* =====================================================
   1. API CONFIGURATION
===================================================== */

const API = "https://resumeiq-mvbc.onrender.com/api";

const ACCOUNT_API = `${API}/accounts/`;
const RESUME_API = `${API}/resumes/`;
const TEMPLATE_API = `${API}/templates/`;
const CHAT_API = `${API}/assistant/chat/`;
const IMPROVE_RESUME_API = `${API}/assistant/improve-resume/`;


// Selected chat attachment


// Resume improvement conversation
let improvementSession = null;


/* =====================================================
   2. AUTHENTICATION HELPERS
===================================================== */

const token = () => localStorage.getItem("authToken");

const userKey = () =>
    `resumeiq_resume_${localStorage.getItem("authUsername") || "unknown"}`;


function showLogin() {
    document.getElementById("loginForm")?.classList.remove("hidden");
    document.getElementById("registerForm")?.classList.add("hidden");
}


function showRegister() {
    document.getElementById("registerForm")?.classList.remove("hidden");
    document.getElementById("loginForm")?.classList.add("hidden");
}


function logout() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUsername");

    location.href = "index.html";
}


/* =====================================================
   3. REGISTER USER
===================================================== */

async function register(event) {
    event.preventDefault();

    const payload = {
        name: document.getElementById("name").value.trim(),
        college: document.getElementById("college").value.trim(),
        course: document.getElementById("course").value.trim(),
        password: document.getElementById("password").value,
        confirm_password: document.getElementById("confirmPassword").value
    };

    try {
        const response = await fetch(`${ACCOUNT_API}register/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || JSON.stringify(data)
            );
        }

        localStorage.setItem("authToken", data.token);
        localStorage.setItem("authUsername", data.username);

        location.href = "dashboard.html";

    } catch (error) {
        alert(error.message);
    }
}


/* =====================================================
   4. LOGIN USER
===================================================== */

async function login(event) {
    event.preventDefault();

    const username = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    try {
        const response = await fetch(`${ACCOUNT_API}login/`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                password
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Login failed");
        }

        localStorage.setItem("authToken", data.token);
        localStorage.setItem("authUsername", data.username);

        location.href = "dashboard.html";

    } catch (error) {
        alert(error.message);
    }
}


/* =====================================================
   5. AUTHENTICATED API REQUEST
===================================================== */

async function authFetch(url, options = {}) {

    const headers = {
        ...(options.headers || {}),
        Authorization: `Token ${token()}`
    };

    const response = await fetch(url, {
        ...options,
        headers
    });

    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        throw new Error(
            data.error ||
            data.detail ||
            `Request failed (${response.status})`
        );
    }

    return data;
}


/* =====================================================
   6. CURRENT RESUME MANAGEMENT
===================================================== */

function currentResumeId() {
    return localStorage.getItem(userKey());
}


function setCurrentResumeId(id) {
    localStorage.setItem(userKey(), String(id));
}


/* =====================================================
   7. UPLOAD RESUME FROM MAIN UPLOAD CARD
===================================================== */

async function uploadResume() {

    const input = document.getElementById("resumeFile");
    const file = input?.files?.[0];

    if (!file) {
        alert("Choose a PDF or DOCX file first.");
        return;
    }

    if (!token()) {
        logout();
        return;
    }

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["pdf", "docx"].includes(extension)) {
        alert("Please upload a PDF or DOCX file.");
        return;
    }

    const formData = new FormData();

    formData.append("title", file.name);
    formData.append("resume_file", file);

    try {
        const response = await fetch(RESUME_API, {
            method: "POST",
            headers: {
                Authorization: `Token ${token()}`
            },
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || JSON.stringify(data)
            );
        }

        setCurrentResumeId(data.id);

        document.getElementById("fileName").textContent = file.name;

        alert("Resume uploaded successfully. Now click Analyse Resume.");

        await loadResumes();

    } catch (error) {
        alert(`Upload failed: ${error.message}`);
        console.error(error);
    }
}


/* =====================================================
   8. ANALYSE RESUME
===================================================== */

async function analyseResume() {

    const id = currentResumeId();

    if (!id) {
        alert("Upload a resume first.");
        return;
    }

    const button = [...document.querySelectorAll("button")]
        .find(button => button.textContent.trim() === "Analyse Resume");

    if (button) {
        button.disabled = true;
        button.textContent = "Analysing...";
    }

    try {
        const data = await authFetch(
            `${RESUME_API}${id}/analyze/`,
            {
                method: "POST"
            }
        );

        renderAnalysis(data);

        alert("Analysis completed and saved.");

    } catch (error) {
        alert(`Analysis failed: ${error.message}`);
        console.error(error);

    } finally {
        if (button) {
            button.disabled = false;
            button.textContent = "Analyse Resume";
        }
    }
}


/* =====================================================
   9. DISPLAY RESUME ANALYSIS
===================================================== */

function renderAnalysis(data) {

    const section = document.getElementById("analysisSection");

    if (!section) return;

    section.classList.remove("hidden");
    section.style.display = "block";

    const score = document.getElementById("resumeScore");

    if (score) {
        score.textContent = data.is_resume
            ? `${Math.round(data.score)}/100`
            : "N/A";
    }

    const scoreLabel = document.getElementById("scoreLabel");

    if (scoreLabel) {
        scoreLabel.textContent = data.is_resume
            ? "ATS Resume Score"
            : "Document Assessment";
    }

    const scoreExplanation = document.getElementById("scoreExplanation");

    if (scoreExplanation) {
        scoreExplanation.textContent =
            data.score_explanation || data.summary || "";
    }

    const targets = [
        ["strengths", data.strengths],
        ["weaknesses", data.weaknesses],
        ["suggestions", data.suggestions],
        ["missingInformation", data.missing_information],
        ["atsFeedback", data.ats_feedback]
    ];

    targets.forEach(([id, items]) => {

        const element = document.getElementById(id);

        if (!element) return;

        element.innerHTML = (items || [])
            .map(item => `<li>${escapeHTML(item)}</li>`)
            .join("") || "<li>None provided</li>";
    });

    const summary = document.getElementById("analysisSummary");

    if (summary) {
        summary.textContent = data.summary || "";
    }

    const suggestionsDisplay =
        document.getElementById("suggestionsDisplay");

    if (suggestionsDisplay) {
        suggestionsDisplay.innerHTML = (data.suggestions || [])
            .map(item => `<li>${escapeHTML(item)}</li>`)
            .join("");
    }

    section.scrollIntoView({
        behavior: "smooth"
    });
}


/* =====================================================
   10. HTML ESCAPE HELPER
===================================================== */

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}


/* =====================================================
   11. MARKDOWN RENDERING FOR AI CHATBOT
===================================================== */

function formatAIResponse(answer) {

    if (
        !window.marked ||
        typeof window.marked.parse !== "function"
    ) {
        return `<p>${escapeHTML(answer).replace(/\n/g, "<br>")}</p>`;
    }

    if (!window.DOMPurify) {
        return `<p>${escapeHTML(answer).replace(/\n/g, "<br>")}</p>`;
    }

    const html = window.marked.parse(String(answer || ""), {
        breaks: true,
        gfm: true
    });

    return window.DOMPurify.sanitize(html);
}


/* =====================================================
   12. CHAT MESSAGE HELPER
===================================================== */

function addChatMessage(message, className = "ai-message", markdown = false) {

    const chatBox = document.getElementById("chatBox");

    if (!chatBox) return null;

    const element = document.createElement("div");

    element.className = className;

    if (markdown) {
        element.innerHTML = formatAIResponse(message);
    } else {
        element.textContent = message;
    }

    chatBox.appendChild(element);

    chatBox.scrollTop = chatBox.scrollHeight;

    return element;
}


/* =====================================================
   13. SELECT RESUME ATTACHMENT
===================================================== */

function showSelectedChatFile(input) {

    const file = input.files?.[0];

    if (!file) return;

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["pdf", "docx"].includes(extension)) {

        alert("Please select a PDF or DOCX file.");

        input.value = "";

        selectedChatResume = null;

        return;
    }

    selectedChatResume = file;

    improvementSession = null;

    const preview = document.getElementById("resumeAttachmentPreview");
    const fileName = document.getElementById("attachmentFileName");

    if (fileName) {
        fileName.textContent = file.name;
    }

    if (preview) {
        preview.classList.remove("hidden");
    }

    console.log("Resume selected:", file.name);
}


/* =====================================================
   14. REMOVE RESUME ATTACHMENT
===================================================== */

function removeResumeAttachment() {

    const input = document.getElementById("chatResumeFile");

    if (input) {
        input.value = "";
    }

    selectedChatResume = null;
    improvementSession = null;

    const preview = document.getElementById("resumeAttachmentPreview");

    if (preview) {
        preview.classList.add("hidden");
    }

    const fileName = document.getElementById("attachmentFileName");

    if (fileName) {
        fileName.textContent = "";
    }
}


/* =====================================================
   15. UPLOAD CHAT RESUME TO DJANGO
===================================================== */

async function uploadChatResume(file) {

    if (!file) {
        throw new Error("Please select a resume first.");
    }

    const extension = file.name.split(".").pop().toLowerCase();

    if (!["pdf", "docx"].includes(extension)) {
        throw new Error("Only PDF and DOCX files are supported.");
    }

    const formData = new FormData();

    formData.append("title", file.name);
    formData.append("resume_file", file);

    const response = await fetch(RESUME_API, {
        method: "POST",
        headers: {
            Authorization: `Token ${token()}`
        },
        body: formData
    });

    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        throw new Error(
            data.error ||
            data.detail ||
            `Resume upload failed (${response.status})`
        );
    }

    if (!data.id) {
        throw new Error("Resume uploaded, but the server did not return its ID.");
    }

    setCurrentResumeId(data.id);

    await loadResumes();

    return data.id;
}


/* =====================================================
   16. REVIEW RESUME
===================================================== */

async function reviewResumeForImprovement(resumeId, targetRole) {

    return await authFetch(IMPROVE_RESUME_API, {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            resume_id: resumeId,
            action: "review",
            target_role: targetRole
        })

    });
}


/* =====================================================
   17. GENERATE AND DOWNLOAD IMPROVED RESUME
===================================================== */

async function downloadImprovedResume(
    resumeId,
    targetRole,
    additionalInformation
) {

    const response = await fetch(IMPROVE_RESUME_API, {

        method: "POST",

        headers: {
            "Content-Type": "application/json",
            Authorization: `Token ${token()}`
        },

        body: JSON.stringify({

            resume_id: resumeId,

            action: "generate",

            target_role: targetRole,

            additional_information: additionalInformation

        })

    });

    if (!response.ok) {

        let errorData = {};

        try {
            errorData = await response.json();
        } catch {
            errorData = {};
        }

        throw new Error(
            errorData.error ||
            errorData.detail ||
            `Resume generation failed (${response.status})`
        );
    }

    const blob = await response.blob();

    const downloadUrl = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = downloadUrl;

    link.download = "ResumeIQ_Improved_Resume.docx";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
    }, 1000);

    const count = document.getElementById("downloadCount");

    if (count) {
        count.textContent = String(
            (Number(count.textContent) || 0) + 1
        );
    }
}


/* =====================================================
   18. START RESUME IMPROVEMENT WORKFLOW
===================================================== */

async function startResumeImprovement(file, prompt, pendingMessage) {

    if (pendingMessage) {
        pendingMessage.textContent = "Uploading your resume...";
    }

    // Step 1: Upload selected file
    const resumeId = await uploadChatResume(file);

    if (pendingMessage) {
        pendingMessage.textContent = "Resume uploaded. Reviewing your information...";
    }

    addChatMessage(
        `Resume uploaded successfully: ${file.name}`,
        "ai-message"
    );

    // Step 2: Review resume
    const review = await reviewResumeForImprovement(
        resumeId,
        prompt
    );

    const questions = Array.isArray(review.questions)
        ? review.questions
        : [];

    // Save the improvement session
    improvementSession = {
        resumeId: resumeId,
        targetRole: prompt,
        questions: questions
    };

    if (pendingMessage) {
        pendingMessage.remove();
    }

    // Display review result
    const reviewText = [
        review.message || "I've reviewed your resume.",
        ...(questions.length
            ? questions.map((question, index) =>
                `${index + 1}. ${question}`
            )
            : [])
    ].join("\n\n");

    addChatMessage(reviewText, "ai-message", true);

    // Step 3: Ask user for missing information
    if (questions.length > 0) {

        addChatMessage(
            "Please answer the questions above in your next message. " +
            "I'll use your answers along with your existing resume information.",
            "ai-message"
        );

        return;
    }

    // Step 4: No questions; generate using existing resume facts.
    addChatMessage(
        "No additional information is required. Preparing your improved resume...",
        "ai-message"
    );

    await generateResumeFromAnswers(
        "No additional information provided. Use only verified facts from the original resume."
    );
}


/* =====================================================
   19. GENERATE RESUME FROM USER ANSWERS
===================================================== */

async function generateResumeFromAnswers(additionalInformation) {

    if (!improvementSession) {
        throw new Error("No active resume improvement session.");
    }

    const session = improvementSession;

    addChatMessage(
        "Generating your improved resume. Please wait...",
        "ai-message"
    );

    await downloadImprovedResume(
        session.resumeId,
        session.targetRole,
        additionalInformation
    );

    addChatMessage(
        "Your improved resume has been downloaded as a Word document. " +
        "Please verify all names, dates, skills and achievements before using it.",
        "ai-message"
    );

    improvementSession = null;

    removeResumeAttachment();
}


/* =====================================================
   20. AI CAREER ASSISTANT
===================================================== */

async function askAI() {

    const input = document.getElementById("userQuestion");

    const question = input?.value.trim();

    if (!question) {
        return;
    }

    if (!token()) {
        logout();
        return;
    }

    // Display user message
    addChatMessage(question, "user-message");

    input.value = "";

    const pendingMessage = addChatMessage(
        "Thinking...",
        "ai-message"
    );

    try {

        // CASE 1: User is answering resume review questions
        if (improvementSession) {

            if (pendingMessage) {
                pendingMessage.textContent = "Preparing your improved resume...";
            }

            await generateResumeFromAnswers(question);

            if (pendingMessage) {
                pendingMessage.remove();
            }

            return;
        }


        // CASE 2: User has attached a resume
        if (selectedChatResume) {

            const file = selectedChatResume;

            await startResumeImprovement(
                file,
                question,
                pendingMessage
            );

            return;
        }


        // CASE 3: Normal AI chat
        const data = await authFetch(CHAT_API, {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                question: question
            })

        });

        if (pendingMessage) {
            pendingMessage.innerHTML = formatAIResponse(data.answer);
        }

    } catch (error) {

        if (pendingMessage) {
            pendingMessage.textContent = error.message;
        } else {
            addChatMessage(error.message, "ai-message");
        }

        console.error("AI Assistant Error:", error);
    }

    const chatBox = document.getElementById("chatBox");

    if (chatBox) {
        chatBox.scrollTop = chatBox.scrollHeight;
    }
}


/* =====================================================
   21. LOAD USER RESUMES
===================================================== */

async function loadResumes() {

    const box = document.getElementById("myResumesList");

    if (!box || !token()) return;

    try {

        const rows = await authFetch(RESUME_API);

        box.innerHTML = "";

        if (!rows.length) {

            box.textContent = "No resumes uploaded yet.";

            return;
        }

        const count = document.getElementById("resumeCount");

        if (count) {
            count.textContent = rows.length;
        }

        rows.forEach(row => {

            const paragraph = document.createElement("p");

            const link = document.createElement("a");

            link.href = row.resume_file;
            link.target = "_blank";
            link.rel = "noopener";
            link.textContent = row.title;

            paragraph.append(link);

            const button = document.createElement("button");

            button.textContent = "Analyse";

            button.onclick = () => {

                setCurrentResumeId(row.id);

                analyseResume();
            };

            paragraph.append(" ", button);

            box.append(paragraph);
        });

    } catch (error) {

        box.textContent = error.message;

        console.error(error);
    }
}


/* =====================================================
   22. LOAD RESUME TEMPLATES
===================================================== */

async function loadTemplates() {

    const list = document.getElementById("templatesList");

    const top = document.getElementById("topTemplatesList");

    if (!list) return;

    try {

        const response = await fetch(TEMPLATE_API);

        if (!response.ok) {
            throw new Error("Could not load templates.");
        }

        const rows = await response.json();

        list.innerHTML = "";

        if (top) {
            top.innerHTML = "";
        }

        rows.forEach(template => {

            const card = document.createElement("div");

            card.className = "template-card";

            const heading = document.createElement("h3");

            heading.textContent = template.title;

            const description = document.createElement("p");

            description.textContent =
                template.description ||
                template.category_name ||
                "";

            const link = document.createElement("a");

            link.href = template.template_file;
            link.target = "_blank";
            link.rel = "noopener";
            link.textContent = "Download template";

            card.append(
                heading,
                description,
                link
            );

            list.append(card);

            if (template.is_top && top) {
                top.append(card.cloneNode(true));
            }
        });

        if (!rows.length) {
            list.textContent = "No published templates yet.";
        }

    } catch (error) {

        list.textContent = error.message;

        console.error(error);
    }
}


/* =====================================================
   23. DASHBOARD NAVIGATION
===================================================== */

function hideAllSections() {

    document.querySelector(".dashboard-grid")
        ?.classList.add("hidden");

    [
        "analysisSection",
        "extraSection",
        "myResumesSection"
    ].forEach(id => {

        document.getElementById(id)
            ?.classList.add("hidden");
    });
}


function showHome(event) {

    event?.preventDefault();

    hideAllSections();

    document.querySelector(".dashboard-grid")
        ?.classList.remove("hidden");
}


function showSection(section) {

    hideAllSections();

    const box = document.getElementById("extraSection");

    if (box) {

        box.classList.remove("hidden");

        loadTemplates();
    }
}


function showMyResumes() {

    hideAllSections();

    document.getElementById("myResumesSection")
        ?.classList.remove("hidden");

    loadResumes();
}


/* =====================================================
   24. LOAD USER PROFILE
===================================================== */

async function loadUserProfile() {

    if (!token()) return;

    try {

        const data = await authFetch(`${ACCOUNT_API}me/`);

        const element = document.getElementById("profileInitial");

        if (element) {

            element.textContent = (
                data.name ||
                data.username ||
                "U"
            ).charAt(0).toUpperCase();
        }

    } catch (error) {

        console.error("Profile loading error:", error);
    }
}


/* =====================================================
   25. PAGE INITIALIZATION
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    const profile = document.getElementById("profileInitial");

    // Initialize dashboard
    if (profile) {

        if (!token()) {
            location.href = "index.html";
            return;
        }

        loadUserProfile();

        loadResumes();
    }


    // Main resume upload filename
    const fileInput = document.getElementById("resumeFile");

    fileInput?.addEventListener("change", () => {

        const fileName = document.getElementById("fileName");

        if (fileName) {
            fileName.textContent =
                fileInput.files[0]?.name || "";
        }
    });


    // AI chat attachment selection
    const chatFileInput = document.getElementById("chatResumeFile");

    chatFileInput?.addEventListener("change", () => {

        showSelectedChatFile(chatFileInput);

    });


    // Enter key sends chat message
    const questionInput = document.getElementById("userQuestion");

    questionInput?.addEventListener("keydown", event => {

        if (event.key === "Enter" && !event.shiftKey) {

            event.preventDefault();

            askAI();
        }
    });

});

/* =========================================
   CHAT RESUME ATTACHMENT
========================================= */
var selectedChatResume = null;
function showSelectedChatFile(input) {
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

    selectedChatResume = file;

    const preview = document.getElementById("resumeAttachmentPreview");
    const fileName = document.getElementById("attachmentFileName");

    if (preview && fileName) {
        fileName.textContent = "📄 " + file.name;
        preview.classList.remove("hidden");
    }

    console.log("Chat resume selected:", file.name);
}

function removeResumeAttachment() {
    const input = document.getElementById("chatResumeFile");
    const preview = document.getElementById("resumeAttachmentPreview");

    if (input) input.value = "";
    if (preview) preview.classList.add("hidden");

    selectedChatResume = null;

    console.log("Chat resume removed.");
}

// Register the file selection event
function initializeChatAttachment() {
    const input = document.getElementById("chatResumeFile");

    if (!input) {
        console.error("chatResumeFile input not found.");
        return;
    }

    input.addEventListener("change", function () {
        showSelectedChatFile(this);
    });

    console.log("Chat attachment initialized.");
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeChatAttachment);
} else {
    initializeChatAttachment();
}