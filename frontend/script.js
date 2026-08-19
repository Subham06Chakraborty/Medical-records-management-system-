/* =========================
   MOBILE MENU
========================= */

function toggleMenu() {

    const nav = document.querySelector(".nav-links");

    if (nav.style.display === "flex") {

        nav.style.display = "none";

    } else {

        nav.style.display = "flex";

        nav.style.position = "absolute";
        nav.style.top = "82px";
        nav.style.left = "0";
        nav.style.width = "100%";

        nav.style.padding = "25px";

        nav.style.flexDirection = "column";

        nav.style.background = "#0b0b0b";

        nav.style.borderBottom =
            "1px solid rgba(255,255,255,0.1)";
    }
}


/* =========================
   GET STARTED
========================= */

function getStarted() {

    alert(
        "MediVault account registration will be connected here."
    );

}


/* =========================
   LOGIN
========================= */

function openLogin() {

    alert(
        "MediVault login will be connected here."
    );

}


/* =========================
   FEATURES
========================= */

function scrollToFeatures() {

    document
        .getElementById("features")
        .scrollIntoView({
            behavior: "smooth"
        });

}