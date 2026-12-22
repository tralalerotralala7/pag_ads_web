const menuToggle = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
const heroVideos = Array.from(document.querySelectorAll(".hero-video"));
const heroPortPhotos = Array.from(document.querySelectorAll(".hero-port-photo"));
const heroVideoSources = [
  "assets/WhatsApp%20Video%202026-12-22%20at%204.46.51%20PM.mp4",
  "assets/cereales.mp4",
  "assets/cereales%202.mp4",
  "assets/ganado%202.mp4",
  "assets/ganado%20campo.mp4",
  "assets/ganado.mp4",
];
const heroPortPhotoSources = [
  "assets/fotos/buque-portacontenedores.jpeg",
  "puerto/WhatsApp%20Image%202026-12-21%20at%207.48.59%20PM.jpeg",
  "puerto/WhatsApp%20Image%202026-12-21%20at%207.48.59%20PM%20(1).jpeg",
  "puerto/WhatsApp%20Image%202026-12-21%20at%207.49.00%20PM%20(2).jpeg",
  "assets/fotos/terminal-puerto-retiro.jpeg",
];
const heroVideoSpeed = 1.2;
let currentHeroVideo = -1;
let activeHeroVideo = null;
let activeHeroPortPhoto = 0;
let nextHeroVideo = 0;
let isAdvancingHeroVideo = false;

const prepareHeroVideo = (slot, sourceIndex) => {
  const video = heroVideos[slot];
  video.src = heroVideoSources[sourceIndex];
  video.load();
};

const waitForHeroImage = async (image) => {
  if (image.complete && image.naturalWidth > 0) {
    if (image.decode) await image.decode();
    return;
  }

  await new Promise((resolve, reject) => {
    image.addEventListener("load", resolve, { once: true });
    image.addEventListener("error", () => {
      reject(new Error(`No se pudo cargar la imagen ${image.currentSrc || image.src}.`));
    }, { once: true });
  });

  if (image.decode) await image.decode();
};

const waitForHeroVideo = (video) => {
  if (video.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) return Promise.resolve();

  return new Promise((resolve, reject) => {
    video.addEventListener("canplay", resolve, { once: true });
    video.addEventListener("error", () => {
      reject(video.error || new Error("No se pudo cargar el siguiente video del encabezado."));
    }, { once: true });
  });
};

const prepareNextHeroVideo = (sourceIndex) => {
  const nextVideo = heroVideos[nextHeroVideo];
  prepareHeroVideo(nextHeroVideo, sourceIndex);
};

const playPreparedHeroVideo = async (sourceIndex) => {
  const previousVideoIndex = activeHeroVideo;
  const previousVideo = previousVideoIndex === null ? null : heroVideos[previousVideoIndex];
  const previousPhoto = heroPortPhotos[activeHeroPortPhoto];
  const video = heroVideos[nextHeroVideo];

  await waitForHeroVideo(video);
  video.playbackRate = heroVideoSpeed;
  await video.play();
  video.classList.add("is-visible");
  previousPhoto.classList.remove("is-visible");

  if (previousVideo) previousVideo.classList.remove("is-visible");

  activeHeroVideo = nextHeroVideo;
  currentHeroVideo = sourceIndex;
  nextHeroVideo = 1 - activeHeroVideo;

  await new Promise((resolve) => window.setTimeout(resolve, 350));

  if (previousVideo) {
    previousVideo.pause();
    previousVideo.removeAttribute("src");
    previousVideo.load();
  }

  prepareNextHeroVideo((currentHeroVideo + 1) % heroVideoSources.length);
};

const showHeroPortPhoto = async (sourceIndex) => {
  const nextPhotoIndex = 1 - activeHeroPortPhoto;
  const nextPhoto = heroPortPhotos[nextPhotoIndex];
  nextPhoto.src = heroPortPhotoSources[sourceIndex];

  try {
    await waitForHeroImage(nextPhoto);
  } catch (error) {
    console.error("No se pudo cargar una imagen del puerto para el encabezado.", error);
    return false;
  }

  nextPhoto.classList.add("is-visible");
  heroPortPhotos[activeHeroPortPhoto].classList.remove("is-visible");
  activeHeroPortPhoto = nextPhotoIndex;
  return true;
};

const playPortSequence = async (sourceIndex, isInitial = false) => {
  if (!isInitial) {
    const previousVideo = heroVideos[activeHeroVideo];
    const firstPhoto = heroPortPhotos[1 - activeHeroPortPhoto];
    firstPhoto.src = heroPortPhotoSources[0];
    try {
      await waitForHeroImage(firstPhoto);
    } catch (error) {
      console.error("No se pudo cargar la imagen inicial del puerto.", error);
      await playPreparedHeroVideo(sourceIndex);
      return;
    }
    firstPhoto.classList.add("is-visible");
    heroPortPhotos[activeHeroPortPhoto].classList.remove("is-visible");
    previousVideo.classList.remove("is-visible");
    activeHeroPortPhoto = 1 - activeHeroPortPhoto;
    activeHeroVideo = null;

    await new Promise((resolve) => window.setTimeout(resolve, 350));
    previousVideo.pause();
    previousVideo.removeAttribute("src");
    previousVideo.load();
    prepareNextHeroVideo(sourceIndex);
  }

  try {
    for (let imageIndex = 1; imageIndex < heroPortPhotoSources.length; imageIndex += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 1900));
      await showHeroPortPhoto(imageIndex);
    }

    await playPreparedHeroVideo(sourceIndex);
  } catch (error) {
    console.error("No se pudo reproducir el ciclo de videos del encabezado.", error);
    if (activeHeroVideo === null) {
      try {
        await playPreparedHeroVideo(sourceIndex);
      } catch (videoError) {
        console.error("No se pudo iniciar el video del encabezado.", videoError);
      }
    }
  }
};

const advanceHeroVideo = async (videoIndex) => {
  if (isAdvancingHeroVideo || videoIndex !== activeHeroVideo) return;
  isAdvancingHeroVideo = true;

  const nextSourceIndex = (currentHeroVideo + 1) % heroVideoSources.length;

  try {
    if (nextSourceIndex === 0) {
      await playPortSequence(nextSourceIndex);
    } else {
      await playPreparedHeroVideo(nextSourceIndex);
    }
  } catch (error) {
    console.error("No se pudo avanzar al siguiente contenido del encabezado.", error);
  } finally {
    isAdvancingHeroVideo = false;
  }
};

heroVideos.forEach((video, index) => {
  video.addEventListener("ended", () => {
    advanceHeroVideo(index);
  });
});
heroPortPhotoSources.slice(1).forEach((source) => {
  const image = new Image();
  image.src = source;
});
prepareNextHeroVideo(0);
playPortSequence(0, true);

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  primaryNav.classList.toggle("is-open", !isExpanded);
});

primaryNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
  }
});

document.querySelector("#year").textContent = new Date().getFullYear();

const revealElements = document.querySelectorAll(
  ".section-label, .intro-copy, .intro-photo, .business-heading, .business-card, " +
  ".gallery-heading, .gallery-card, .network-copy, .network-visual, " +
  ".contact-copy, .contact-form, .site-footer"
);
const scrollProgressBar = document.querySelector("#scroll-progress-bar");
let progressFrame = 0;

const updateScrollProgress = () => {
  if (progressFrame) return;

  progressFrame = window.requestAnimationFrame(() => {
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
    scrollProgressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
    progressFrame = 0;
  });
};

window.addEventListener("scroll", updateScrollProgress, { passive: true });
window.addEventListener("resize", updateScrollProgress);
updateScrollProgress();

let activeScrollFrame = 0;
let restoreScrollBehavior = null;
let removeScrollInterrupts = () => {};

const cancelScrollAnimation = () => {
  if (!activeScrollFrame) return;

  window.cancelAnimationFrame(activeScrollFrame);
  activeScrollFrame = 0;
  document.documentElement.style.scrollBehavior = restoreScrollBehavior;
  removeScrollInterrupts();
};

const animateScrollTo = (target) => {
  cancelScrollAnimation();

  const root = document.documentElement;
  const start = window.scrollY;
  const scrollMargin = Number.parseFloat(window.getComputedStyle(target).scrollMarginTop) || 0;
  const destination = Math.max(
    0,
    Math.min(
      root.scrollHeight - window.innerHeight,
      target.getBoundingClientRect().top + start - scrollMargin
    )
  );
  const distance = destination - start;

  if (Math.abs(distance) < 2) return;

  const duration = Math.min(850, Math.max(460, Math.abs(distance) * 0.32));
  const startTime = performance.now();
  restoreScrollBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";

  const interruptKeys = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "]);
  const handleKeydown = (event) => {
    if (interruptKeys.has(event.key)) cancelScrollAnimation();
  };
  const interruptOptions = { passive: true };
  window.addEventListener("wheel", cancelScrollAnimation, interruptOptions);
  window.addEventListener("touchstart", cancelScrollAnimation, interruptOptions);
  window.addEventListener("keydown", handleKeydown);
  removeScrollInterrupts = () => {
    window.removeEventListener("wheel", cancelScrollAnimation, interruptOptions);
    window.removeEventListener("touchstart", cancelScrollAnimation, interruptOptions);
    window.removeEventListener("keydown", handleKeydown);
  };

  const animate = (now) => {
    const progress = Math.min((now - startTime) / duration, 1);
    const easedProgress = progress < 0.5
      ? 4 * progress ** 3
      : 1 - ((-2 * progress + 2) ** 3) / 2;

    window.scrollTo(0, start + distance * easedProgress);

    if (progress < 1) {
      activeScrollFrame = window.requestAnimationFrame(animate);
      return;
    }

    activeScrollFrame = 0;
    root.style.scrollBehavior = restoreScrollBehavior;
    removeScrollInterrupts();
  };

  activeScrollFrame = window.requestAnimationFrame(animate);
};

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.querySelector(link.getAttribute("href"));
    if (!target) return;

    event.preventDefault();
    menuToggle.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
    animateScrollTo(target);
    target.focus({ preventScroll: true });
    history.pushState(null, "", link.getAttribute("href"));
  });
});

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      entry.target.classList.toggle("is-visible", entry.isIntersecting);
    });
  }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });

  revealElements.forEach((element, index) => {
    element.style.setProperty("--reveal-delay", `${(index % 4) * 90}ms`);
    element.classList.add("reveal");
    revealObserver.observe(element);
  });
}

document.querySelector("#contact-form").addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(event.currentTarget);
  const message = [
    `Hola, soy ${formData.get("name")}.`,
    formData.get("company") && `Empresa: ${formData.get("company")}`,
    `Correo: ${formData.get("email")}`,
    formData.get("phone") && `Teléfono: ${formData.get("phone")}`,
    "",
    formData.get("message"),
  ].filter(Boolean).join("\n");
  const whatsappUrl = `https://wa.me/5491166196408?text=${encodeURIComponent(message)}`;
  const whatsappWindow = window.open(whatsappUrl, "_blank");

  if (whatsappWindow) {
    whatsappWindow.opener = null;
  } else {
    window.location.assign(whatsappUrl);
  }
});
