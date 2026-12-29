import $ from "jquery";
import { Fancybox } from "@fancyapps/ui";
import "@fancyapps/ui/dist/fancybox/fancybox.css";
import { dragDropInit } from "@amec/webasset/dragdrop";
import { showLoader } from "@amec/webasset/preloader";
import { showMessage, showErrorMessage } from "@amec/webasset/utils";
import { escapeHtml } from "../utils.js";
import { can } from "../service/permission.js";
import { uploadProductImages } from "./data.js";
import { extractApiError } from "./shared.js";

const IMAGE_FIELD_NAME = "prod-image-files";
const ALLOWED_IMAGE_EXT = /\.(jpe?g|png|webp|gif)$/i;
const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_UPLOAD_BATCH = 10;

export const productImages = {
	items: [],
	isUploading: false,

	init() {
		this.initDropzone();
		this.bindEvents();
		this.render();
	},

	initDropzone() {
		const $container = $("#product-images-dropzone");
		if (!$container.length) return;
		$container.html(
			dragDropInit({
				id: IMAGE_FIELD_NAME,
				name: IMAGE_FIELD_NAME,
				multiple: true,
				accept: ".jpg,.jpeg,.png,.webp,.gif",
				height: "h-auto",
				text: "ลากรูปภาพสินค้ามาวางที่นี่ หรือคลิกเพื่อเลือกรูป (JPG / PNG / WEBP / GIF, สูงสุด 10 MB ต่อรูป)",
			}),
		);
		$container
			.find(".dropZone")
			.removeClass("min-h-60 rounded-lg")
			.addClass("min-h-24 p-2");
	},

	setImages(images = []) {
		const normalized = Array.isArray(images)
			? images
					.filter((img) => img && typeof img === "object" && img.url)
					.map((img) => ({
						storedName: img.storedName || "",
						originalName: img.originalName || img.storedName || "image",
						mimeType: img.mimeType || "image/jpeg",
						size: Number(img.size || 0),
						url: String(img.url),
						isPrimary: Boolean(img.isPrimary),
					}))
			: [];

		if (normalized.length > 0 && !normalized.some((i) => i.isPrimary)) {
			normalized[0].isPrimary = true;
		}
		this.items = normalized;
		this.render();
	},

	getImages() {
		return this.items.map((img) => ({ ...img }));
	},

	setPrimary(index) {
		if (!can("product:write")) return;
		if (index < 0 || index >= this.items.length) return;
		this.items = this.items.map((img, i) => ({
			...img,
			isPrimary: i === index,
		}));
		this.render();
	},

	removeAt(index) {
		if (!can("product:write")) return;
		if (index < 0 || index >= this.items.length) return;
		this.items.splice(index, 1);
		if (this.items.length > 0 && !this.items.some((i) => i.isPrimary)) {
			this.items[0].isPrimary = true;
		}
		this.render();
	},

	openLightbox(startIndex = 0) {
		if (!this.items.length) return;
		Fancybox.show(
			this.items.map((img) => ({
				src: img.url,
				type: "image",
				caption: img.originalName || img.storedName || "Product Image",
			})),
			{ startIndex },
		);
	},

	async handleUploadFiles(fileList) {
		const files = Array.from(fileList || []);
		if (!files.length || this.isUploading) return;

		if (files.length > MAX_UPLOAD_BATCH) {
			showErrorMessage(`อัปโหลดได้สูงสุดครั้งละ ${MAX_UPLOAD_BATCH} รูป`);
			return;
		}

		for (const file of files) {
			if (!ALLOWED_IMAGE_EXT.test(file.name || "")) {
				showErrorMessage(
					`ไฟล์ "${file.name}" ไม่รองรับ (รองรับเฉพาะ JPG, PNG, WEBP, GIF)`,
				);
				return;
			}
			if (file.size > MAX_IMAGE_SIZE_BYTES) {
				showErrorMessage(`ไฟล์ "${file.name}" มีขนาดเกิน 10 MB`);
				return;
			}
		}

		const formData = new FormData();
		files.forEach((file) => formData.append("files", file));

		this.isUploading = true;
		showLoader({ show: true });
		try {
			const uploaded = await uploadProductImages(formData);
			const added = Array.isArray(uploaded) ? uploaded : [];
			if (!added.length) return;

			const hasPrimary = this.items.some((i) => i.isPrimary);
			added.forEach((img, idx) => {
				this.items.push({
					storedName: img.storedName || "",
					originalName: img.originalName || img.storedName || "image",
					mimeType: img.mimeType || "image/jpeg",
					size: Number(img.size || 0),
					url: String(img.url),
					isPrimary: !hasPrimary && idx === 0,
				});
			});

			this.render();
			showMessage(
				`อัปโหลดรูปภาพสำเร็จ ${added.length} รูป (กดบันทึกสินค้าเพื่อยืนยันการเปลี่ยนแปลง)`,
				"success",
			);
		} catch (error) {
			showErrorMessage(
				extractApiError(error, "Failed to upload product images"),
			);
		} finally {
			this.isUploading = false;
			$(`#${IMAGE_FIELD_NAME}`).val("");
			showLoader({ show: false });
		}
	},

	render() {
		const count = this.items.length;
		$("#product-images-count").text(
			`${count} ${count === 1 ? "image" : "images"}`,
		);

		const $gallery = $("#product-images-gallery");
		if (!$gallery.length) return;

		if (!count) {
			$gallery.html(
				`<div class="col-span-full text-sm text-mute py-4 text-center">No product images uploaded yet.</div>`,
			);
			return;
		}

		const html = this.items
			.map((img, idx) => {
				const primaryBorder = img.isPrimary
					? "border-t-4 border-t-accent"
					: "border-t-4 border-t-base-300";
				const primaryBadge = img.isPrimary
					? `<span class="badge badge-sm badge-accent font-mono uppercase absolute top-2 left-2">PRIMARY</span>`
					: "";
				const starBtnClass = img.isPrimary
					? "btn-primary"
					: "btn-outline border-base-300";

				return `
					<div class="bg-base-100 border border-base-300 ${primaryBorder} flex flex-col">
						<div class="relative aspect-square bg-base-200 overflow-hidden cursor-pointer prod-img-preview"
							 data-index="${idx}" title="Click to preview">
							<img src="${escapeHtml(img.url)}"
								 alt="${escapeHtml(img.originalName)}"
								 class="w-full h-full object-cover"
								 loading="lazy" />
							${primaryBadge}
						</div>
						<div class="p-2 border-t border-base-200 flex flex-col gap-2">
							<span class="text-xs text-mute font-mono truncate" title="${escapeHtml(img.originalName)}">
								${escapeHtml(img.originalName)}
							</span>
							<div class="flex items-center justify-between gap-1">
								<button type="button"
										class="btn btn-sm ${starBtnClass} flex-1 gap-1 prod-img-primary product-write-only"
										data-index="${idx}"
										title="Set as primary image"
										${img.isPrimary ? "disabled" : ""}>
									<span class="material-symbols-outlined text-[16px]">star</span>
								</button>
								<button type="button"
										class="btn btn-sm btn-outline border-base-300 prod-img-preview"
										data-index="${idx}"
										title="Preview">
									<span class="material-symbols-outlined text-[16px]">zoom_in</span>
								</button>
								<button type="button"
										class="btn btn-sm btn-outline btn-error prod-img-remove product-write-only"
										data-index="${idx}"
										title="Remove image">
									<span class="material-symbols-outlined text-[16px]">delete</span>
								</button>
							</div>
						</div>
					</div>
				`;
			})
			.join("");

		$gallery.html(html);
	},

	bindEvents() {
		const self = this;

		$(document)
			.off("change.prod-images", `#${IMAGE_FIELD_NAME}`)
			.on("change.prod-images", `#${IMAGE_FIELD_NAME}`, function () {
				if (this.files?.length) {
					self.handleUploadFiles(this.files);
				}
			});

		$(document)
			.off("dragover.prod-images", "#product-images-dropzone .dropZone")
			.on("dragover.prod-images", "#product-images-dropzone .dropZone", (e) => {
				e.preventDefault();
			});

		$(document)
			.off("drop.prod-images", "#product-images-dropzone .dropZone")
			.on("drop.prod-images", "#product-images-dropzone .dropZone", (e) => {
				e.preventDefault();
				const droppedFiles = e.originalEvent?.dataTransfer?.files;
				if (droppedFiles?.length) {
					self.handleUploadFiles(droppedFiles);
				}
			});

		$(document)
			.off("click.prod-images", ".prod-img-preview")
			.on("click.prod-images", ".prod-img-preview", function () {
				const idx = Number($(this).data("index"));
				self.openLightbox(idx);
			});

		$(document)
			.off("click.prod-images", ".prod-img-primary")
			.on("click.prod-images", ".prod-img-primary", function () {
				const idx = Number($(this).data("index"));
				self.setPrimary(idx);
			});

		$(document)
			.off("click.prod-images", ".prod-img-remove")
			.on("click.prod-images", ".prod-img-remove", function () {
				const idx = Number($(this).data("index"));
				self.removeAt(idx);
			});
	},
};
