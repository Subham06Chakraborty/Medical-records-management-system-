/* =========================================================
   MEDIVAULT
   PATIENT LOGIN JAVASCRIPT
========================================================= */


/* =========================
   SHOW / HIDE PASSWORD
========================= */

function togglePatientPassword() {

    const passwordInput =
        document.getElementById("patientPassword");

    const button =
        document.querySelector(".show-password");

    if (!passwordInput) {
        return;
    }

    if (passwordInput.type === "password") {

        passwordInput.type = "text";

        if (button) {
            button.textContent = "HIDE";
        }

    } else {

        passwordInput.type = "password";

        if (button) {
            button.textContent = "SHOW";
        }
    }
}


/* =========================
   PATIENT LOGIN
========================= */

function patientLogin(event) {

    event.preventDefault();

    const emailInput =
        document.getElementById("patientEmail");

    const passwordInput =
        document.getElementById("patientPassword");

    const message =
        document.getElementById("formMessage");


    if (!emailInput || !passwordInput) {
        return;
    }


    const email =
        emailInput.value.trim();

    const password =
        passwordInput.value.trim();


    /* Clear previous errors */

    emailInput.classList.remove("input-error");
    passwordInput.classList.remove("input-error");


    if (message) {
        message.textContent = "";
        message.className = "form-message";
    }


    /* =========================
       EMAIL VALIDATION
    ========================= */

    if (email === "") {

        emailInput.classList.add("input-error");

        if (message) {
            message.textContent =
                "Please enter your email address.";

            message.classList.add("error-message");
        }

        emailInput.focus();

        return;
    }


    const emailPattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


    if (!emailPattern.test(email)) {

        emailInput.classList.add("input-error");

        if (message) {
            message.textContent =
                "Please enter a valid email address.";

            message.classList.add("error-message");
        }

        emailInput.focus();

        return;
    }


    /* =========================
       PASSWORD VALIDATION
    ========================= */

    if (password === "") {

        passwordInput.classList.add("input-error");

        if (message) {
            message.textContent =
                "Please enter your password.";

            message.classList.add("error-message");
        }

        passwordInput.focus();

        return;
    }


    /* =========================
       LOGIN SUCCESS
       
       IMPORTANT:
       This is FRONTEND ONLY.

       Your friend's backend can
       replace this section later.
    ========================= */

    if (message) {

        message.textContent =
            "Login details validated successfully.";

        message.classList.add("success");
    }


    /*
        Temporary frontend behavior.

        Later, replace this with something like:

        fetch("YOUR_BACKEND_LOGIN_URL", {
            method: "POST",
            ...
        });
    */

    console.log("Patient login:", {
        email: email,
        password: password
    });
}


/* =========================
   FORGOT PASSWORD
========================= */

function patientForgotPassword(event) {

    event.preventDefault();

    const emailInput =
        document.getElementById("patientEmail");

    const message =
        document.getElementById("formMessage");


    if (!emailInput) {
        return;
    }


    const email =
        emailInput.value.trim();


    if (email === "") {

        emailInput.classList.add("input-error");

        if (message) {

            message.textContent =
                "Enter your email first.";

            message.className =
                "form-message error-message";
        }

        emailInput.focus();

        return;
    }


    if (message) {

        message.textContent =
            "Password reset request submitted.";

        message.className =
            "form-message success";
    }


    console.log(
        "Patient password reset:",
        email
    );
}


/* =========================
   PAGE INITIALIZATION
========================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        const loginForm =
            document.getElementById("patientLoginForm");


        if (loginForm) {

            loginForm.addEventListener(
                "submit",
                patientLogin
            );
        }


        const forgotPassword =
            document.querySelector(
                ".forgot-password"
            );


        if (forgotPassword) {

            forgotPassword.addEventListener(
                "click",
                patientForgotPassword
            );
        }

    }
);