/* =========================================================
   MEDIVAULT
   DOCTOR LOGIN JAVASCRIPT
========================================================= */


/* =========================
   SHOW / HIDE PASSWORD
========================= */

function toggleDoctorPassword() {

    const passwordInput =
        document.getElementById("doctorPassword");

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
   DOCTOR LOGIN
========================= */

function doctorLogin(event) {

    event.preventDefault();


    const emailInput =
        document.getElementById("doctorEmail");

    const passwordInput =
        document.getElementById("doctorPassword");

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

        message.className =
            "form-message";
    }


    /* =========================
       EMAIL VALIDATION
    ========================= */

    if (email === "") {

        emailInput.classList.add("input-error");

        if (message) {

            message.textContent =
                "Please enter your email address.";

            message.classList.add(
                "error-message"
            );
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

            message.classList.add(
                "error-message"
            );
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

            message.classList.add(
                "error-message"
            );
        }

        passwordInput.focus();

        return;
    }


    /* =========================
       FRONTEND LOGIN
       
       BACKEND WILL BE CONNECTED
       LATER BY YOUR FRIEND.
    ========================= */

    if (message) {

        message.textContent =
            "Login details validated successfully.";

        message.classList.add(
            "success"
        );
    }


    console.log("Doctor login:", {
        email: email,
        password: password
    });
}


/* =========================
   FORGOT PASSWORD
========================= */

function doctorForgotPassword(event) {

    event.preventDefault();


    const emailInput =
        document.getElementById("doctorEmail");

    const message =
        document.getElementById("formMessage");


    if (!emailInput) {
        return;
    }


    const email =
        emailInput.value.trim();


    if (email === "") {

        emailInput.classList.add(
            "input-error"
        );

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
        "Doctor password reset:",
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
            document.getElementById(
                "doctorLoginForm"
            );


        if (loginForm) {

            loginForm.addEventListener(
                "submit",
                doctorLogin
            );
        }


        const forgotPassword =
            document.querySelector(
                ".forgot-password"
            );


        if (forgotPassword) {

            forgotPassword.addEventListener(
                "click",
                doctorForgotPassword
            );
        }

    }
);