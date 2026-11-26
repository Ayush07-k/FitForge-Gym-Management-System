// FitForge - Main Application

const $ = (selector, root = document) =>
    root.querySelector(selector);

const $$ = (selector, root = document) =>
    [...root.querySelectorAll(selector)];


const pageContent = $("#pageContent");
const modal = $("#modalBackdrop");
const modalForm = $("#modalForm");


let currentPage = "dashboard";
let authMode = "login";

let editingId = null;
let editingCollection = null;


const titles = {

    dashboard: "Dashboard",
    members: "Members",
    trainers: "Trainers",
    plans: "Membership Plans",
    payments: "Payments",
    attendance: "Attendance",
    settings: "Settings"

};


const today = () => {

    return new Date().toISOString().slice(0, 10);

};


const money = (amount) => {

    return "₹" + Number(amount || 0).toLocaleString("en-IN");

};


const escapeHTML = (value) => {

    return String(value ?? "").replace(/[&<>"']/g, character => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"

    }[character]));

};


const byId = (collection, id) => {

    if (!collection || id === undefined || id === null) return undefined;

    return DB.get(collection).find(
        item => String(item.id) === String(id)
    );

};


const memberName = (id) => {

    return byId("members", id)?.name || "Deleted member";

};


const planName = (id) => {

    return byId("plans", id)?.name || "No plan";

};


// Notification message

function notify(message) {

    const toast = $("#toast");

    toast.textContent = message;

    toast.classList.add("show");

    setTimeout(() => {

        toast.classList.remove("show");

    }, 2600);

}


// Login and Signup

function setAuth(mode) {

    authMode = mode;

    $("#authTitle").textContent =
        mode === "login"
            ? "Sign in to FitForge"
            : "Create your account";


    $("#authEyebrow").textContent =
        mode === "login"
            ? "WELCOME BACK"
            : "GET STARTED";


    $("#authSubtitle").textContent =
        mode === "login"
            ? "Enter your details to continue."
            : "Set up your local gym administrator account.";


    $("#nameField").hidden = mode === "login";

    $("#authName").required = mode === "signup";


    $("#authSubmit").innerHTML =
        mode === "login"
            ? "Sign In <span>→</span>"
            : "Create Account <span>→</span>";


    $("#authSwitch").innerHTML =
        mode === "login"
            ? 'New to FitForge? <button type="button" id="toggleAuth">Create an account</button>'
            : 'Already have an account? <button type="button" id="toggleAuth">Sign in</button>';


    $("#toggleAuth").addEventListener("click", () => {

        setAuth(
            authMode === "login"
                ? "signup"
                : "login"
        );

    });

}


// Show Login Screen

function showAuth() {

    DB.logout();

    $("#appShell").hidden = true;

    $("#authScreen").hidden = false;

    setAuth("login");

}


// Show Dashboard

function showApp() {

    const user = DB.currentUser();

    if (!user) {

        showAuth();

        return;

    }

    $("#authScreen").hidden = true;

    $("#appShell").hidden = false;


    $("#sidebarUserName").textContent = user.name;

    $("#topUserName").textContent = user.name;


    $("#userAvatar").textContent =
        user.name.charAt(0).toUpperCase();

    $("#topAvatar").textContent =
        user.name.charAt(0).toUpperCase();


    $("#todayLabel").textContent =
        new Date().toLocaleDateString("en-IN", {

            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric"

        });


    renderPage(currentPage);

}


// Login Form

$("#authForm").addEventListener("submit", event => {

    event.preventDefault();

    const email = $("#authEmail").value.trim();

    const password = $("#authPassword").value;


    if (authMode === "login") {

        if (!DB.login(email, password)) {

            notify("Incorrect email or password.");

            return;

        }

    } else {

        const result = DB.signup(
            $("#authName").value.trim(),
            email,
            password
        );

        if (!result.ok) {

            notify(result.message);

            return;

        }

    }


    showApp();

    notify(
        authMode === "login"
            ? "Welcome back!"
            : "Account created successfully."
    );

});


// Navigation

$("#logoutBtn").addEventListener("click", showAuth);

$("#topProfile").addEventListener("click", () => {

    renderPage("settings");

});


$("#mobileMenu").addEventListener("click", () => {

    $("#sidebar").classList.toggle("open");

});


$$(".nav-link[data-page]").forEach(button => {

    button.addEventListener("click", () => {

        currentPage = button.dataset.page;

        $("#sidebar").classList.remove("open");

        renderPage(currentPage);

    });

});


// Page Heading

function pageIntro(title, subtitle, button = "") {

    return `

        <div class="page-intro">

            <div>

                <h1>${title}</h1>

                <p>${subtitle}</p>

            </div>

            ${button ? `<div class="actions">${button}</div>` : ""}

        </div>

    `;

}


// Dashboard Cards

function stat(label, value, foot, icon) {

    return `

        <div class="stat-card">

            <div class="stat-top">

                <span>${label}</span>

                <span class="stat-icon">${icon}</span>

            </div>

            <div class="stat-value">${value}</div>

            <div class="stat-foot">${foot}</div>

        </div>

    `;

}


// Common Table

function table(headers, rows, empty = "No records found.") {

    return `

        <div class="table-wrap">

            <table>

                <thead>

                    <tr>

                        ${headers.map(header => `<th>${header}</th>`).join("")}

                    </tr>

                </thead>

                <tbody>

                    ${rows ||`


                        <tr>

                            <td colspan="${headers.length}">

                                <div class="empty-state">
                                    ${empty}
                                </div>

                            </td>

                        </tr>

                    `}

                </tbody>

            </table>

        </div>

    `;

}


// Edit and Delete Buttons

function actionButtons(id) {

    return `

        <div class="row-actions">

            <button class="icon-btn"
                data-action="edit"
                data-id="${id}">
                Edit
            </button>

            <button class="icon-btn"
                data-action="delete"
                data-id="${id}">
                Delete
            </button>

        </div>

    `;

}


// Member Table Rows

function memberRows(list) {

    return list.map(member => `

        <tr>

            <td>

                <div class="person-cell">

                    <span class="mini-avatar">
                        ${escapeHTML(member.name[0] || "M")}
                    </span>

                    <strong>${escapeHTML(member.name)}</strong>

                </div>

            </td>

            <td>${escapeHTML(member.phone)}</td>

            <td>${escapeHTML(planName(member.planId))}</td>

            <td>${escapeHTML(member.joinDate)}</td>

            <td>

                <span class="badge ${member.status.toLowerCase()}">

                    ${escapeHTML(member.status)}

                </span>

            </td>

            <td>${actionButtons(member.id)}</td>

        </tr>

    `).join("");

}


// Dashboard Page

function renderDashboard() {

    const members = DB.get("members");

    const trainers = DB.get("trainers");

    const payments = DB.get("payments");


    const active = members.filter(
        member => member.status === "Active"
    ).length;


    const revenue = payments
        .filter(payment => payment.status === "Paid")
        .reduce((sum, payment) => sum + Number(payment.amount), 0);


    const attendance = DB.get("attendance")
        .filter(item => item.date === today()).length;


    const recent = payments.slice(0, 5).map(payment => `

        <tr>

            <td>${escapeHTML(memberName(payment.memberId))}</td>

            <td>${escapeHTML(payment.date)}</td>

            <td>${money(payment.amount)}</td>

            <td>
                <span class="badge">
                    ${escapeHTML(payment.status)}
                </span>
            </td>

        </tr>

    `).join("");


    const expiring = members
        .filter(member => member.expiryDate >= today())
        .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
        .slice(0, 5)
        .map(member => `

            <tr>

                <td>${escapeHTML(member.name)}</td>

                <td>${escapeHTML(planName(member.planId))}</td>

                <td>${escapeHTML(member.expiryDate)}</td>

            </tr>

        `).join("");


    pageContent.innerHTML =

        pageIntro(
            "Good to see you 👋",
            "Here’s what’s happening at your gym today.",
            `<button class="btn btn-primary" data-open="member">＋ Add Member</button>`
        )

        +

        `

        <div class="stat-grid">

            ${stat("TOTAL MEMBERS", members.length, "All registered members", "♙")}

            ${stat("ACTIVE MEMBERS", active, "Currently active", "✓")}

            ${stat("TOTAL TRAINERS", trainers.length, "Your coaching team", "♟")}

            ${stat("PAYMENTS COLLECTED", money(revenue), "All-time paid payments", "₹")}

        </div>


        <div class="content-grid">

            <div class="panel">

                <div class="panel-head">

                    <h3>Recent Payments</h3>

                    <small>Latest transactions</small>

                </div>

                ${table(
                    ["MEMBER", "DATE", "AMOUNT", "STATUS"],
                    recent,
                    "No payments yet."
                )}

            </div>


            <div class="panel">

                <div class="panel-head">

                    <h3>Membership Expiry</h3>

                    <small>Upcoming members</small>

                </div>

                ${table(
                    ["MEMBER", "PLAN", "EXPIRES"],
                    expiring,
                    "No upcoming expiry dates."
                )}

            </div>

        </div>


        <div class="content-grid" style="margin-top:16px">

            <div class="panel">

                <div class="panel-head">

                    <h3>Quick Actions</h3>

                    <small>Common tasks</small>

                </div>

                <div class="actions">

                    <button class="btn btn-primary" data-open="member">
                        ＋ Register Member
                    </button>

                    <button class="btn btn-quiet" data-open="payment">
                        ＋ Record Payment
                    </button>

                    <button class="btn btn-quiet" data-page-go="attendance">
                        Mark Attendance
                    </button>

                </div>

            </div>


            <div class="panel">

                <div class="panel-head">

                    <h3>Today's Activity</h3>                    <small>${today()}</small>

                </div>

                <div class="stat-value">${attendance}</div>

                <div class="stat-foot">
                    Attendance entries recorded today
                </div>

            </div>

        </div>

        `;

}


// Members Page

function renderMembers() {

    const rows = memberRows(DB.get("members"));

    pageContent.innerHTML =

        pageIntro(
            "Members",
            "Manage registrations, membership details and status.",
            `<button class="btn btn-primary" data-open="member">＋ Add Member</button>`
        )

        +

        `

        <div class="panel">

            <div class="toolbar">

                <input
                    class="search-input"
                    id="tableSearch"
                    placeholder="Search name, email or phone..."
                >

                <span class="muted" style="font-size:11px">
                    ${DB.get("members").length} members
                </span>

            </div>

            <div id="membersTable">

                ${table(
                    ["MEMBER", "PHONE", "PLAN", "JOIN DATE", "STATUS", "ACTIONS"],
                    rows,
                    "No members added yet."
                )}

            </div>

        </div>

        `;


    $("#tableSearch").addEventListener("input", event => {

        const query = event.target.value.toLowerCase();

        const list = DB.get("members").filter(member =>

            [
                member.name,
                member.email,
                member.phone
            ].some(value => String(value).toLowerCase().includes(query))

        );


        $("#membersTable").innerHTML = table(

            ["MEMBER", "PHONE", "PLAN", "JOIN DATE", "STATUS", "ACTIONS"],

            memberRows(list),

            "No matching members."

        );

    });

}


// Trainers Page

function renderTrainers() {

    const rows = DB.get("trainers").map(trainer => `

        <tr>

            <td>

                <div class="person-cell">

                    <span class="mini-avatar">
                        ${escapeHTML(trainer.name[0])}
                    </span>

                    <strong>${escapeHTML(trainer.name)}</strong>

                </div>

            </td>

            <td>${escapeHTML(trainer.specialty)}</td>

            <td>${escapeHTML(trainer.phone)}</td>

            <td>${money(trainer.salary)}</td>

            <td>${actionButtons(trainer.id)}</td>

        </tr>

    `).join("");


    pageContent.innerHTML =

        pageIntro(
            "Trainers",
            "Keep your coaching team and contact details organized.",
            `<button class="btn btn-primary" data-open="trainer">＋ Add Trainer</button>`
        )

        +

        `

        <div class="panel">

            ${table(
                ["TRAINER", "SPECIALTY", "PHONE", "MONTHLY SALARY", "ACTIONS"],
                rows,
                "No trainers added yet."
            )}

        </div>

        `;

}


// Membership Plans Page

function renderPlans() {

    pageContent.innerHTML =

        pageIntro(
            "Membership Plans",
            "Choose a plan and keep your pricing clear.",
            `<button class="btn btn-primary" data-open="plan">＋ Add Plan</button>`
        )

        +

        `

        <div class="plans-grid">

            ${DB.get("plans").map((plan, index) => `

                <div class="plan-card ${index === 3 ? "featured" : ""}">

                    <p class="eyebrow">
                        ${index === 3 ? "BEST VALUE" : "MEMBERSHIP"}
                    </p>

                    <h3>${escapeHTML(plan.name)}</h3>

                    <div class="plan-price">

                        ${money(plan.price)}

                        <small>/ plan</small>

                    </div>

                    <div class="plan-duration">

                        ${plan.duration} month${plan.duration > 1 ? "s" : ""} access

                    </div>

                    <p>
                        ${escapeHTML(plan.description || "Gym membership access.")}
                    </p>

                    <div class="actions">

                        <button
                            class="btn btn-quiet"
                            data-action="edit"
                            data-id="${plan.id}"
                        >
                            Edit
                        </button>

                        <button
                            class="btn btn-danger"
                            data-action="delete"
                            data-id="${plan.id}"
                        >
                            Delete
                        </button>

                    </div>

                </div>

            `).join("")}

        </div>

        `;

}


// Payments Page

function renderPayments() {

    const rows = DB.get("payments").map(payment => `

        <tr>

            <td>${escapeHTML(memberName(payment.memberId))}</td>

            <td>${escapeHTML(payment.date)}</td>

            <td>${escapeHTML(payment.method)}</td>

            <td><strong>${money(payment.amount)}</strong></td>

            <td>

                <span class="badge ${payment.status.toLowerCase()}">

                    ${escapeHTML(payment.status)}

                </span>

            </td>

            <td>${actionButtons(payment.id)}</td>

        </tr>

    `).join("");


    const total = DB.get("payments")
        .filter(payment => payment.status === "Paid")
        .reduce((sum, payment) => sum + Number(payment.amount), 0);


    pageContent.innerHTML =

        pageIntro(
            "Payments",
            "Record membership fees and review transaction history.",
            `<button class="btn btn-primary" data-open="payment">＋ Record Payment</button>`
        )

        +

        `

        <div class="stat-grid">

            ${stat("TOTAL COLLECTED", money(total), "Successful payments", "₹")}

            ${stat("TRANSACTIONS", DB.get("payments").length, "All recorded payments", "▤")}

        </div>

        <div class="panel">

            ${table(
                ["MEMBER", "DATE", "METHOD", "AMOUNT", "STATUS", "ACTIONS"],
                rows,
                "No payments recorded yet."
            )}

        </div>

        `;

}


// Attendance Page

function renderAttendance() {

    const rows = DB.get("attendance")
        .filter(item => item.date === today())
        .map(item => `

            <tr>

                <td>${escapeHTML(memberName(item.memberId))}</td>

                <td>${escapeHTML(item.date)}</td>

                <td>${escapeHTML(item.time)}</td>

                <td>
                    <span class="badge">Present</span>
                </td>

                <td>${actionButtons(item.id)}</td>

            </tr>

        `).join("");


    const totalAttendance = DB.get("attendance")
        .filter(item => item.date === today()).length;


    const activeMembers = DB.get("members")
        .filter(member => member.status === "Active").length;


    pageContent.innerHTML =

        pageIntro(
            "Attendance",
            "Mark member check-ins and view today's attendance.",
            `<button class="btn btn-primary" data-open="attendance">＋ Mark Attendance</button>`
        )

        +

        `

        <div class="stat-grid">

            ${stat("CHECK-INS TODAY", totalAttendance, "Attendance entries today", "◷")}

            ${stat("ACTIVE MEMBERS", activeMembers, "Eligible members", "♙")}

        </div>

        <div class="panel">

            ${table(
                ["MEMBER", "DATE", "CHECK-IN TIME", "STATUS", "ACTIONS"],
                rows,
                "No attendance marked today."
            )}

        </div>

        `;

}


// Settings Page

function renderSettings() {

    const user = DB.currentUser();

    pageContent.innerHTML =

        pageIntro(
            "Settings",
            "Manage your local FitForge workspace."
        )

        +

        `

        <div class="settings-grid">

            <div class="panel">

                <div class="panel-head">
                    <h3>Administrator Profile</h3>
                </div>

                <div class="settings-item">

                    <strong>${escapeHTML(user.name)}</strong>

                    <p>${escapeHTML(user.email)}</p>

                </div>

                <div class="settings-item">

                    <strong>Storage</strong>

                    <p>
                        Your members, trainers, payments and attendance
                        are saved in this browser using Local Storage.
                    </p>

                </div>

            </div>


            <div class="panel">

                <div class="panel-head">
                    <h3>Data Management</h3>
                </div>

                <div class="settings-item">

                    <strong>Export backup</strong>

                    <p>Download a JSON copy of your current gym records.</p>

                    <button class="btn btn-primary" id="exportBtn">
                        Export data
                    </button>

                </div>


                <div class="settings-item">

                    <strong>Import backup</strong>

                    <p>Restore data from a previously exported FitForge JSON file.</p>

                    <input
                        type="file"
                        id="importFile"
                        accept=".json,application/json"
                    >

                </div>


                <div class="settings-item">

                    <strong>Reset demo data</strong>

                    <p>
                        Restore the original sample members, trainers and plans.
                        This replaces current data.
                    </p>

                    <button class="btn btn-danger" id="resetBtn">
                        Reset sample data
                    </button>

                </div>

            </div>

        </div>

        `;

}


// Render Selected Page

function renderPage(page) {

    currentPage = page;

    $("#pageHeading").textContent = titles[page] || "Dashboard";


    $$(".nav-link[data-page]").forEach(button => {

        button.classList.toggle(
            "active",
            button.dataset.page === page
        );

    });


    const pages = {

        dashboard: renderDashboard,
        members: renderMembers,
        trainers: renderTrainers,
        plans: renderPlans,
        payments: renderPayments,
        attendance: renderAttendance,
        settings: renderSettings

    };


    (pages[page] || renderDashboard)();

}


// Create Form Fields

function field(name, label, type = "text", options = {}) {

    const full = options.full ? "full" : "";

    let control = "";


    if (type === "select") {

        control = `

            <select
                id="f_${name}"
                name="${name}"
                ${options.required === false ? "" : "required"}
            >

                ${options.options.map(option => `

                    <option value="${escapeHTML(option.value)}">

                        ${escapeHTML(option.label)}

                    </option>

                `).join("")}

            </select>

        `;

    } else if (type === "textarea") {

        control = `

            <textarea
                id="f_${name}"
                name="${name}"
                rows="3"
                ${options.required === false ? "" : "required"}
            ></textarea>

        `;

    } else {

        control = `

            <input
                id="f_${name}"
                name="${name}"
                type="${type}"
                ${options.required === false ? "" : "required"}
                ${options.min !== undefined ? `min="${options.min}"` : ""}
                ${options.step ? `step="${options.step}"` : ""}
                ${options.placeholder ? `placeholder="${escapeHTML(options.placeholder)}"` : ""}
            >

        `;

    }


    return `

        <div class="field ${full}">

            <label for="f_${name}">${label}</label>

            ${control}

        </div>

    `;

}


// Open Add/Edit Modal

function openModal(type, record = null) {

    editingId = record?.id || null;


    const collections = {

        member: "members",
        trainer: "trainers",
        plan: "plans",
        payment: "payments",
        attendance: "attendance"

    };


    editingCollection = collections[type];


    const plans = DB.get("plans").map(plan => ({

        value: plan.id,

        label: `${plan.name} — ${money(plan.price)}`

    }));


    const members = DB.get("members").map(member => ({

        value: member.id,

        label: member.name

    }));


    let html = "";

    let title = "";

    const data = record || {};


// Member Form

        if (type === "member") {
        title = record ? "Edit member" : "Register new member";

        html =

            field("name", "Full name", "text", {
                placeholder: "Member name"
            })

            +

            field("email", "Email address", "email", {
                required: false
            })

            +

            field("phone", "Phone number", "tel")

            +

            field("planId", "Membership plan", "select", {
                options: plans
            })

            +

            field("joinDate", "Joining date", "date")

            +

            field("status", "Status", "select", {

                options: ["Active", "Expired", "Inactive"].map(status => ({

                    value: status,
                    label: status

                }))

            })

            +

            field("expiryDate", "Expiry date", "date");

    }


    // Trainer Form

    if (type === "trainer") {

        title = record ? "Edit trainer" : "Add trainer";

        html =

            field("name", "Full name")

            +

            field("specialty", "Specialty")

            +

            field("phone", "Phone number", "tel")

            +

            field("email", "Email address", "email", {
                required: false
            })

            +

            field("salary", "Monthly salary (₹)", "number", {
                min: 0,
                step: "1"
            });

    }


    // Membership Plan Form

    if (type === "plan") {

        title = record ? "Edit plan" : "Create membership plan";

        html =

            field("name", "Plan name")

            +

            field("price", "Price (₹)", "number", {
                min: 0,
                step: "1"
            })

            +

            field("duration", "Duration (months)", "number", {
                min: 1,
                step: "1"
            })

            +

            field("description", "Description", "textarea", {
                full: true,
                required: false
            });

    }


    // Payment Form

    if (type === "payment") {

        title = "Record a payment";

        html =

            field("memberId", "Select member", "select", {
                options: members
            })

            +

            field("amount", "Amount (₹)", "number", {
                min: 0,
                step: "1"
            })

            +

            field("method", "Payment method", "select", {

                options: ["Cash", "UPI", "Card", "Bank Transfer"].map(method => ({

                    value: method,
                    label: method

                }))

            })

            +

            field("date", "Payment date", "date")

            +

            field("status", "Payment status", "select", {

                options: ["Paid", "Pending"].map(status => ({

                    value: status,
                    label: status

                }))

            });

    }


    // Attendance Form

    if (type === "attendance") {

        title = "Mark attendance";

        html =

            field("memberId", "Select member", "select", {
                options: members
            })

            +

            field("date", "Date", "date")

            +

            field("time", "Check-in time", "time");

    }


    $("#modalTitle").textContent = title;

    $("#modalFields").innerHTML = html;

    modal.hidden = false;


    $("#saveModal").textContent =
        record ? "Update record" : "Save record";


    // Fill existing values during editing

    Object.entries(data).forEach(([key, value]) => {

        const element = $("#f_" + key);

        if (element) {

            element.value = value;

        }

    });


    // Default values for new member

    if (type === "member" && !record) {

        $("#f_joinDate").value = today();

        $("#f_expiryDate").value = addMonths(
            today(),
            Number(byId("plans", $("#f_planId").value)?.duration || 1)
        );

    }


    // Default payment details

    if (type === "payment" && !record) {

        $("#f_date").value = today();

        $("#f_amount").value = Number(
            byId("plans", DB.get("members")[0]?.planId)?.price || 500
        );

    }


    // Default attendance details

    if (type === "attendance" && !record) {

        $("#f_date").value = today();

        $("#f_time").value = new Date()
            .toTimeString()
            .slice(0, 5);

    }


    // Update expiry date when plan changes

    if (type === "member") {

        $("#f_planId").addEventListener("change", () => {

            $("#f_expiryDate").value = addMonths(

                $("#f_joinDate").value,

                Number(
                    byId("plans", $("#f_planId").value)?.duration || 1
                )

            );

        });


        $("#f_joinDate").addEventListener("change", () => {

            $("#f_expiryDate").value = addMonths(

                $("#f_joinDate").value,

                Number(
                    byId("plans", $("#f_planId").value)?.duration || 1
                )

            );

        });

    }


    // Set payment amount based on selected member

    if (type === "payment") {

        $("#f_memberId").addEventListener("change", () => {

            const member = byId(
                "members",
                $("#f_memberId").value
            );

            const plan = member && byId(
                "plans",
                member.planId
            );

            if (plan) {

                $("#f_amount").value = plan.price;

            }

        });

    }

}


// Add Months to a Date

function addMonths(date, months) {

    if (!date) {
        return today();
    }

    const newDate = new Date(date + "T12:00:00");

    newDate.setMonth(
        newDate.getMonth() + months
    );

    return newDate.toISOString().slice(0, 10);

}


// Close Modal

function closeModal() {

    modal.hidden = true;

    modalForm.reset();

    editingId = null;

    editingCollection = null;

}


$("#closeModal").addEventListener("click", closeModal);

$("#cancelModal").addEventListener("click", closeModal);


modal.addEventListener("click", event => {

    if (event.target === modal) {

        closeModal();

    }

});


// Save Form Data

modalForm.addEventListener("submit", event => {

    event.preventDefault();


    const form = Object.fromEntries(
        new FormData(modalForm).entries()
    );


    if (
        editingCollection === "members" &&
        form.expiryDate < today()
    ) {

        form.status = "Expired";

    }


    if (editingId !== null && editingId !== undefined) {

        // Find the original record first. This also handles IDs stored
        // as numbers in older Local Storage data.
        const existingRecord = DB.get(editingCollection).find(
            item => String(item.id) === String(editingId)
        );

        if (!existingRecord) {
            notify("Member record was not found. Please refresh and try again.");
            return;
        }

        const updated = DB.update(
            editingCollection,
            existingRecord.id,
            form
        );

        if (!updated) {
            notify("Update failed. Please try again.");
            return;
        }

        notify("Record updated successfully.");

    } else {

        if (
            editingCollection === "attendance" &&
            DB.get("attendance").some(item =>
                item.memberId === form.memberId &&
                item.date === form.date
            )
        ) {

            notify("Attendance is already marked for this member today.");

            return;

        }


        DB.add(editingCollection, form);

        notify("Record saved successfully.");

    }


    closeModal();

    renderPage(currentPage);

});


// Handle Add, Edit and Delete Buttons

pageContent.addEventListener("click", event => {

    const openButton = event.target.closest("[data-open]");

    if (openButton) {
        openModal(openButton.dataset.open);
        return;
    }

    const pageButton = event.target.closest("[data-page-go]");

    if (pageButton) {
        renderPage(pageButton.dataset.pageGo);
        return;
    }

    const actionButton = event.target.closest("[data-action]");

    if (!actionButton) return;

    const id = actionButton.dataset.id;

    const collections = {
        members: "members",
        trainers: "trainers",
        plans: "plans",
        payments: "payments",
        attendance: "attendance"
    };

    const types = {
        members: "member",
        trainers: "trainer",
        plans: "plan",
        payments: "payment",
        attendance: "attendance"
    };

    const collection = collections[currentPage];

    if (!collection) {
        notify("This action is not available on this page.");
        return;
    }

    const record = DB.get(collection).find(
        item => String(item.id) === String(id)
    );

    if (!record) {
        notify("Record not found. Please refresh the page.");
        return;
    }

    if (actionButton.dataset.action === "edit") {
        openModal(types[currentPage], record);
        return;
    }

    if (
        actionButton.dataset.action === "delete" &&
        confirm("Delete this record?")
    ) {
        const removed = DB.remove(collection, record.id);

        if (removed === false) {
            notify("Could not delete this record.");
            return;
        }

        notify("Record deleted.");
        renderPage(currentPage);
    }

});



// Export Data

$("#exportBtn")?.addEventListener("click", () => {

    const blob = new Blob(
        [DB.exportData()],
        { type: "application/json" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "fitforge-backup.json";

    link.click();

    URL.revokeObjectURL(url);

    notify("Backup downloaded.");

});


// Import Data

$("#importFile")?.addEventListener("change", async event => {

    const file = event.target.files[0];

    if (!file) {
        return;
    }

    try {

        DB.importData(await file.text());

        notify("Backup imported. Please sign in again.");

        showAuth();

    } catch (error) {

        notify("Could not import this file.");

    }

});


// Reset Sample Data

$("#resetBtn")?.addEventListener("click", () => {

    if (
        confirm("This will replace all current records with sample data. Continue?")
    ) {

        DB.reset();

        notify("Sample data restored.");

        renderPage("settings");

    }

});


// Start Application

if (DB.currentUser()) {

    showApp();

} else {

    $("#authScreen").hidden = false;

    setAuth("login");

}