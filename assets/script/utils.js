import { initAuthen, sessionTimeOut, clearAuth } from "@amec/webasset/authen";
import { getConfig } from "@amec/webasset/config";
import { decryptText } from "@amec/webasset/crypto";
import {
	getMenu,
	getGroup,
	deleteMenu,
	deleteGroup,
	displayEmpInfo,
} from "@amec/webasset/indexDB";
import { getCookie, setCookie, getTimeLeft } from "@amec/webasset/jsCookie";
import { initNavbar } from "@amec/webasset/navbar";
import { showbgLoader } from "@amec/webasset/preloader";
import {
	initSidebar,
	setSidebarMenu,
	expandMenu,
	timeOutLayout,
} from "@amec/webasset/sidebar";
import { root } from "@amec/webasset/utils";
import {
	clearPermissions,
	loadUserPermissions,
	applyPagePolicy,
} from "./service/permission.js";

const SIDEBAR_CACHE_KEY = "amec_sidebar_html";
const SIDEBAR_CACHE_META_KEY = "amec_sidebar_meta";

export const saveSidebarSnapshot = (meta = null) => {
	try {
		const sb = document.getElementById("sidebar");
		if (sb && sb.querySelector("#sidebar-menu")) {
			sessionStorage.setItem(SIDEBAR_CACHE_KEY, sb.outerHTML);
			if (meta) {
				sessionStorage.setItem(
					SIDEBAR_CACHE_META_KEY,
					JSON.stringify(meta),
				);
			}
		}
	} catch {
		// Ignore storage quota or private mode errors
	}
};

export const clearSidebarSnapshot = () => {
	try {
		sessionStorage.removeItem(SIDEBAR_CACHE_KEY);
		sessionStorage.removeItem(SIDEBAR_CACHE_META_KEY);
	} catch {
		// Ignore storage errors
	}
};

const isSidebarHydrated = (expectedId, expectedLang) => {
	try {
		const sb = document.getElementById("sidebar");
		if (
			!sb ||
			!sb.querySelector("#sidebar-menu") ||
			!sb.querySelector("#profile")
		) {
			return false;
		}
		const rawMeta = sessionStorage.getItem(SIDEBAR_CACHE_META_KEY);
		if (!rawMeta) return false;
		const meta = JSON.parse(rawMeta);
		return meta.id === expectedId && meta.lang === expectedLang;
	} catch {
		return false;
	}
};

const clearCachedAuth = async (id) => {
	clearSidebarSnapshot();
	if (!id) return;
	await Promise.all([deleteGroup(id), deleteMenu(id)]).catch(() => {});
};

const getAppOptions = () => {
	const pgmName = `<div class="space-y-space-xs max-w-3xl">
        <div class="flex items-center gap-1">
            <span class="px-1.5 py-0.5 bg-accent text-white font-mono text-[9px] uppercase tracking-wider font-bold">PUR-008P</span>
        </div>
        <h1 class="text-neutral font-head font-bold uppercase text-lg leading-tight tracking-tight">Procurement</h1>
    </div>`;
	return {
		icon: `${process.env.APP_ENV}/assets/images/logo.svg`,
		iconLogo: `${process.env.APP_ENV}/assets/images/logo.svg`,
		programName: pgmName,
		sidebarClass: `bg-white! text-base-content! border-r border-base-300! size-xl md:shadow-sm`,
	};
};

const initFromCache = async (opt) => {
	const { APP_NAME, APP_ID, TIMEOUT } = getConfig();
	const cookie = getCookie(APP_NAME);
	if (!cookie) {
		const lastEmpno = localStorage.getItem("amecUserLogin");
		await clearCachedAuth(lastEmpno ? `${APP_ID}-${lastEmpno}` : null);
		document.documentElement.classList.add("leaving-app");
		window.location.replace(`${root}/form/authen/index/${APP_ID}`);
		return false;
	}

	setCookie(APP_NAME, cookie, TIMEOUT || 30);
	const indexedDBID = decryptText(cookie, APP_NAME);
	const [appid, empno] = indexedDBID.split("-");

	// Parallel IndexedDB reads (single round-trip)
	const [cachedMenu, cachedGroup, info] = await Promise.all([
		getMenu(indexedDBID),
		getGroup(indexedDBID),
		displayEmpInfo(empno),
	]);
	if (!cachedMenu?.data || !cachedGroup?.data || !info) {
		return null;
	}

	const menu = cachedMenu.data;
	const group = cachedGroup.data;

	localStorage.setItem("amecUserLogin", empno);
	if ($("#user-login").length === 0) {
		$("body").prepend('<div id="user-login"></div>');
	}
	$("#user-login")
		.attr("empno", empno)
		.attr("empname", info.SNAME)
		.attr("appid", appid)
		.attr("groupcode", group.GROUP_CODE)
		.attr("program", indexedDBID);

	const lang = opt.lang || "en";
	if (opt.navbar !== false) {
		initNavbar(opt);
	}
	if (opt.sidebar !== false) {
		if (isSidebarHydrated(indexedDBID, lang)) {
			// Skip initSidebar() + setSidebarMenu() to avoid DOM teardown / flicker
			const toggleId = opt.toggleId || "my-drawer-2";
			if (!$(".drawer-side > .drawer-overlay").length) {
				$("#sidebar").before(
					`<label for="${toggleId}" aria-label="close sidebar" class="drawer-overlay"></label>`,
				);
			}
			if (!$("#handleTimeout").length) {
				$("body").append(timeOutLayout());
			}
			if (opt.navbar !== false && info) {
				const { APP_IMG } = getConfig();
				const profileImg = info.image
					? info.image
					: `${APP_IMG}/avatar.png`;
				$("#nav-profile").html(
					`<img alt="${info.SNAME}" src="${profileImg}" />`,
				);
			}
		} else {
			initSidebar(opt);
			await setSidebarMenu(menu, info, lang);
			saveSidebarSnapshot({ id: indexedDBID, lang });
		}
	}

	if ($("#bgpreload").length) {
		showbgLoader({ show: false });
	}

	const pin = localStorage.getItem("pin");
	if (pin === undefined || pin === null) {
		expandMenu();
	}

	$(document)
		.off("click.webformAuth", "#delete-cookie")
		.on("click.webformAuth", "#delete-cookie", async function (e) {
			e.preventDefault();
			clearSidebarSnapshot();
			clearPermissions();
			await clearAuth(indexedDBID);
		});

	$(document)
		.off("click.webformAuth", ".logout")
		.on("click.webformAuth", ".logout", async function (e) {
			e.preventDefault();
			clearSidebarSnapshot();
			clearPermissions();
			await clearAuth(indexedDBID);
			localStorage.removeItem("amecUserLogin");
		});

	if (!window.__APP_SESSION_WATCHER__) {
		window.__APP_SESSION_WATCHER__ = setInterval(async () => {
			const ck = await getCookie(APP_NAME);
			if (!ck) {
				document.documentElement.classList.add("leaving-app");
				await clearCachedAuth(indexedDBID);
				window.location.reload();
				return;
			}
			const timeLeft = await getTimeLeft(APP_NAME);
			if (timeLeft > 0 && timeLeft <= 0.5 * 60 * 1000) {
				sessionTimeOut();
			}
		}, 1000 * 5);
	}

	$(document)
		.off("draw.dt.appPerm")
		.on("draw.dt.appPerm", () => applyPagePolicy());

	await loadUserPermissions({
		program: appid,
		groupId: group.GROUP_ID,
		userId: empno,
	});

	return true;
};

export const initApp = async (opt = {}) => {
	if (window.__APP_INIT_PROMISE__) {
		return window.__APP_INIT_PROMISE__;
	}

	const mergedOpt = {
		...getAppOptions(),
		...opt,
	};

	window.__APP_INIT_PROMISE__ = (async () => {
		try {
			const cached = await initFromCache(mergedOpt);
			if (cached === null) {
				const res = await initAuthen(mergedOpt);
				if (res) {
					const program = $("#user-login").attr("program") || "";
					saveSidebarSnapshot({
						id: program,
						lang: mergedOpt.lang || "en",
					});
					const [appid, empno] = program.split("-");
					const cachedGroup = program
						? await getGroup(program)
						: null;
					$(document)
						.off("draw.dt.appPerm")
						.on("draw.dt.appPerm", () => applyPagePolicy());
					await loadUserPermissions({
						program: appid,
						groupId: cachedGroup?.data?.GROUP_ID,
						userId: empno,
						force: true,
					});
				}
				return res;
			}
			return cached;
		} catch (error) {
			window.__APP_INIT_PROMISE__ = null;
			console.error(error);
			return false;
		}
	})();

	return window.__APP_INIT_PROMISE__;
};

function styleTablePagination(tableEl) {
	const pagination = $(tableEl).closest(".dt-container").find(".dt-paging");
	const nav = pagination.find("nav");
	nav.addClass("join");
	nav.find(".dt-paging-button").each(function () {
		const btn = $(this);
		const isCurrent = btn.hasClass("current");
		const isDisabled = btn.hasClass("disabled");

		btn.removeClass(
			"btn-primary btn-outline border-base-300 btn-disabled",
		).addClass("join-item btn btn-xs");

		if (isCurrent) {
			btn.addClass("btn-primary");
		} else {
			btn.addClass("btn-outline border-base-300");
		}

		if (isDisabled && !isCurrent) {
			btn.addClass("btn-disabled");
		}
	});

	nav.find(".ellipsis").addClass(
		"join-item btn btn-xs btn-outline border-base-300 btn-disabled",
	);
}

export const tableOpt = {
	dom: `<"overflow-x-auto"t><"dt-footer-bar px-space-md py-3 bg-base-100 border-t border-base-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-mute"<"table-info"i><"table-page"p>>`,
	order: [[0, "asc"]],
	pageLength: 25,
	responsive: false,
	pagingType: "simple_numbers",
	language: {
		info: 'Showing <strong class="text-primary">_START_ - _END_</strong> of <strong class="text-primary">_TOTAL_</strong> records',
		infoEmpty:
			'Showing <strong class="text-primary">0 - 0</strong> of <strong class="text-primary">0</strong> records',
		paginate: {
			previous: "«",
			next: "»",
			first: "«",
			last: "»",
		},
		search: "",
		searchPlaceholder: "Filter records...",
		loadingRecords: `<span class="loading loading-spinner loading-xl"></span>`,
		emptyTable: `<span class="text-[14px] text-gray-600 font-medium">Have no record found</span>`,
		zeroRecords: "ไม่พบข้อมูลที่ต้องการ",
		lengthMenu: "_MENU_",
		infoFiltered: "(filtered from _MAX_ total)",
	},
	drawCallback: function (settings) {
		styleTablePagination(this);
	},
	initComplete: function (settings, json) {
		$(this).closest(".tableArea").find(".table-loader").addClass("hidden");
		styleTablePagination(this);
		$(this)
			.off("column-sizing.dt.amecPaging")
			.on("column-sizing.dt.amecPaging", () =>
				styleTablePagination(this),
			);
		const container = $(this.api().table().container());
		return { container };
	},
};

export function tableFillSelect(selector, data, valueKey, labelKey) {
	const element = $(selector);
	element.find("option:not(:first)").remove();
	data.forEach((item) => {
		element.append(
			`<option value="${item[valueKey]}">${item[labelKey]}</option>`,
		);
	});
}

export function escapeHtml(value) {
	return String(value ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#039;");
}

export function escapeAttribute(value) {
	return escapeHtml(value);
}
