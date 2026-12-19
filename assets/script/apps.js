import "@flaticon/flaticon-uicons/css/all/all.css";
import dayjs from "dayjs";
import { showLoader } from "@amec/webasset/preloader";
import { initApp, saveSidebarSnapshot } from "./utils";

export const appReady = (window.appReady = initApp().catch((error) => {
	console.error(error);
	return false;
}));

$(document).on("click", ".msg-close", function (e) {
	e.preventDefault();
	const alertBox = $(this).closest(".alert");
	alertBox.removeClass("opacity-100");
	alertBox.addClass("opacity-0");
	setTimeout(() => {
		alertBox.remove();
	}, 700);
});

// Accordion: bind ONLY on summary so clicking child links does NOT collapse the menu
$(document).on("click", ".mainmenu > details > summary", function () {
	const currentDetails = $(this).parent("details");
	$(".mainmenu > details").not(currentDetails).removeAttr("open");
});

$("#confirm_close").on("click", function () {
	$("#confirm_reason").val("");
});

$(document).on("focus", ".input-number", function (e) {
	this.select();
});

$(document).on("keyup", ".input-number", function (e) {
	let value = $(this).val();
	value = value.replace(/[^\d.-]/g, "");
	value = value.replace(/(?!^)-/g, "");
	const parts = value.split(".");
	if (parts.length > 2) value = parts[0] + "." + parts.slice(1).join("");
	$(this).val(value);
});

$(document).on("change", ".fdate", function (e) {
	if ($(this).hasClass("sdate-report")) {
		const row = $(this).closest(".fieldset");
		const edate = row.find(".edate-report").val();
		if (edate == "") {
			const newdate = dayjs($(this).val())
				.add(30, "days")
				.format("YYYY-MM-DD");
			row.find(".edate-report").val(newdate);
		}
	}
});

$(document).on("click", "#goback", async function (e) {
	e.preventDefault();
	window.history.back();
});

// Smooth Navigation UX: Top progress bar + sidebar collapse state sync
const startNavProgress = () => {
	const bar = document.getElementById("nav-progress-bar");
	if (!bar) return;
	bar.classList.remove("is-done");
	bar.classList.add("is-loading");
};

const resetNavProgress = (event) => {
	const bar = document.getElementById("nav-progress-bar");
	if (bar) {
		bar.classList.remove("is-loading", "is-done");
	}
	if (event?.persisted && $("#preload").length) {
		showLoader({ show: false });
	}
};

window.addEventListener("pageshow", resetNavProgress);

$(document).on("click", "a[href]", function (e) {
	if (
		e.isDefaultPrevented() ||
		e.metaKey ||
		e.ctrlKey ||
		e.shiftKey ||
		e.altKey ||
		e.which === 2
	) {
		return;
	}
	const href = $(this).attr("href");
	const target = $(this).attr("target");
	if (
		!href ||
		href.startsWith("#") ||
		href.startsWith("javascript:") ||
		href.startsWith("mailto:") ||
		href.startsWith("tel:") ||
		(target && target !== "_self") ||
		$(this).is("[download]")
	) {
		return;
	}
	try {
		const dest = new URL(href, window.location.href);
		if (
			dest.origin === window.location.origin &&
			dest.href !== window.location.href
		) {
			startNavProgress();
			if ($(this).closest("#sidebar-menu").length) {
				showLoader();
			}
		}
	} catch {
		// Ignore malformed URLs
	}
});

// Sync sidebar-collapsed state on <html> & persist updated toggle icon to snapshot
$(document).on("click", "#sidebarToggle", function () {
	setTimeout(() => {
		const isCollapsed = localStorage.getItem("pin") === "false";
		document.documentElement.classList.toggle(
			"sidebar-collapsed",
			isCollapsed,
		);
		saveSidebarSnapshot();
	}, 0);
});

// Skip view transition when logging out
document.addEventListener(
	"click",
	(event) => {
		if (event.target?.closest?.(".logout, #delete-cookie")) {
			document.documentElement.classList.add("leaving-app");
		}
	},
	true,
);

// Skip view transition when leaving app or going to non-shell routes
window.addEventListener("pageswap", (event) => {
	if (!event.viewTransition) return;
	if (document.documentElement.classList.contains("leaving-app")) {
		event.viewTransition.skipTransition();
		return;
	}
	const destUrl = event.activation?.entry?.url || "";
	const appBase = (
		document.querySelector('meta[name="base_url"]')?.content || ""
	).replace(/\/+$/, "");
	if (!destUrl || !appBase) return;
	try {
		const dest = new URL(destUrl);
		const base = new URL(appBase);
		const destPath = dest.pathname.replace(/\/+$/, "");
		const basePath = base.pathname.replace(/\/+$/, "");
		const outsideApp =
			dest.origin !== base.origin ||
			(destPath !== basePath && !destPath.startsWith(`${basePath}/`));
		const nonShellRoute =
			destPath === `${basePath}/authen` ||
			destPath.startsWith(`${basePath}/authen/`);
		if (outsideApp || nonShellRoute) {
			event.viewTransition.skipTransition();
		}
	} catch {
		// Ignore malformed URLs
	}
});
