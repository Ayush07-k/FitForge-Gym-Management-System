// FitForge - Local Storage Management

const DB = (() => {

    const KEY = "fitforge_database_v1";
    const SESSION = "fitforge_session_v1";

    // Default membership plans

    const defaultPlans = [

        {
            id: "plan_month",
            name: "Monthly",
            price: 500,
            duration: 1,
            description: "Flexible monthly gym access."
        },

        {
            id: "plan_quarter",
            name: "Quarterly",
            price: 1500,
            duration: 3,
            description: "Three months of consistent training."
        },

        {
            id: "plan_half",
            name: "Half-Yearly",
            price: 2500,
            duration: 6,
            description: "A six-month commitment plan."
        },

        {
            id: "plan_year",
            name: "Yearly",
            price: 5000,
            duration: 12,
            description: "Best value for a full year."
        }

    ];


    // Sample project data

    const starter = {

        users: [

            {
                id: "user_admin",
                name: "FitForge Admin",
                email: "admin@fitforge.com",
                password: "FitForge123"
            }

        ],

        members: [

            {
                id: "m_101",
                name: "Rahul Sharma",
                email: "rahul@example.com",
                phone: "9876543210",
                planId: "plan_month",
                joinDate: "2026-11-01",
                status: "Active",
                expiryDate: "2026-12-01"
            },

            {
                id: "m_102",
                name: "Priya Verma",
                email: "priya@example.com",
                phone: "9876543211",
                planId: "plan_year",
                joinDate: "2026-08-12",
                status: "Active",
                expiryDate: "2027-08-12"
            },

            {
                id: "m_103",
                name: "Aman Singh",
                email: "aman@example.com",
                phone: "9876543212",
                planId: "plan_quarter",
                joinDate: "2026-07-01",
                status: "Expired",
                expiryDate: "2026-10-01"
            }

        ],

        trainers: [

            {
                id: "t_101",
                name: "Vikram Patel",
                specialty: "Strength Training",
                phone: "9876500001",
                email: "vikram@example.com",
                salary: 25000
            },

            {
                id: "t_102",
                name: "Neha Gupta",
                specialty: "Yoga & Fitness",
                phone: "9876500002",
                email: "neha@example.com",
                salary: 22000
            }

        ],

        plans: defaultPlans,

        payments: [

            {
                id: "p_101",
                memberId: "m_101",
                amount: 500,
                method: "UPI",
                date: "2026-11-01",
                status: "Paid"
            },

            {
                id: "p_102",
                memberId: "m_102",
                amount: 5000,
                method: "Card",
                date: "2026-08-12",
                status: "Paid"
            }

        ],

        attendance: []

    };


    // Load saved data

    function load() {

        try {

            const saved = localStorage.getItem(KEY);

            if (!saved) {

                localStorage.setItem(
                    KEY,
                    JSON.stringify(starter)
                );

                return structuredClone(starter);

            }

            const data = JSON.parse(saved);

            for (const key of Object.keys(starter)) {

                if (!Array.isArray(data[key])) {

                    data[key] = structuredClone(starter[key]);

                }

            }

            return data;

        } catch (error) {

            localStorage.setItem(
                KEY,
                JSON.stringify(starter)
            );

            return structuredClone(starter);

        }

    }


    let data = load();


    // Save data

    const save = () => {

        localStorage.setItem(
            KEY,
            JSON.stringify(data)
        );

    };


    // Generate unique ID

    const createId = (prefix) => {

        return `${prefix}_${Date.now()}_${Math.random()
            .toString(36)
            .slice(2, 7)}`;

    };


    // Get all records

    const get = (key) => {

        return data[key];

    };


    // Add a new record

    const add = (key, item) => {

        const record = {
            id: createId(key[0]),
            ...item
        };

        data[key].unshift(record);

        save();

        return record;

    };


    // Update existing record

    const update = (key, recordId, changes) => {

        const index = data[key].findIndex(
            item => item.id === recordId
        );

        if (index === -1) {
            return false;
        }

        data[key][index] = {
            ...data[key][index],
            ...changes
        };

        save();

        return true;

    };


    // Delete record

    const remove = (key, recordId) => {

        data[key] = data[key].filter(
            item => item.id !== recordId
        );

        save();

    };


    return {

        get,
        add,
        update,
        remove,
        save,

        // Current logged-in user

        currentUser() {

            const userId = sessionStorage.getItem(SESSION);

            return data.users.find(
                user => user.id === userId
            ) || null;

        },


        // Login

        login(email, password) {

            const user = data.users.find(item =>

                item.email.toLowerCase() === email.toLowerCase()
                &&
                item.password === password

            );

            if (!user) {
                return false;
            }

            sessionStorage.setItem(
                SESSION,
                user.id
            );

            return true;

        },


        // Create account

        signup(name, email, password) {

            const exists = data.users.some(user =>

                user.email.toLowerCase() === email.toLowerCase()

            );

            if (exists) {

                return {
                    ok: false,
                    message: "An account with this email already exists."
                };

            }

            const user = {

                id: createId("user"),
                name,
                email,
                password

            };

            data.users.push(user);

            save();

            sessionStorage.setItem(
                SESSION,
                user.id
            );

            return {
                ok: true
            };

        },


        // Logout

        logout() {

            sessionStorage.removeItem(SESSION);

        },


        // Reset sample data

        reset() {

            data = structuredClone(starter);

            save();

        },


        // Export backup

        exportData() {

            return JSON.stringify(data, null, 2);

        },


        // Import backup

        importData(json) {

            const parsed = JSON.parse(json);

            for (const key of Object.keys(starter)) {

                if (!Array.isArray(parsed[key])) {

                    throw new Error("Invalid backup file.");

                }

            }

            data = parsed;

            save();

        }

    };

})();