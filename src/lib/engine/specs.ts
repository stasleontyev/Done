// Technical requirements for every image asset in the catalogue. Pure data, safe for the browser.
// layout: store / poster / slide / card are composed (model draws a text-free visual, copy and logo are set in the brand fonts);
// art = image only, no text; scene = a photographic mockup where the model places the attached logo.

export type Frame = { w: number; h: number; label: string };
export type Visual = "ui" | "photo" | "art" | "scene" | "none";
export type Spec = { frames: Frame[]; visual: Visual; layout: "poster" | "store" | "card" | "slide" | "art" | "scene"; note: string; brief: string };

export const SPECS: Record<string, Spec> = {
  social: { visual: "photo", layout: "poster", note: "3 feed posts, 1080 × 1350 px (4:5), PNG, sRGB. Headline in the top third, logo bottom left, 64 px safe margins, text under 20% of the area.",
    brief: "Feed posts that stop the scroll by calm confidence, not by noise. One idea per post.",
    frames: [{ w: 1080, h: 1350, label: "Post 1" }, { w: 1080, h: 1350, label: "Post 2" }, { w: 1080, h: 1350, label: "Post 3" }] },
  deck: { visual: "photo", layout: "slide", note: "3 slides, 1920 × 1080 px (16:9), PNG: title, statement, closing. 96 px margins, headline max 2 lines.",
    brief: "Presentation slides for investors and clients: one statement per slide, generous whitespace.",
    frames: [{ w: 1920, h: 1080, label: "Title" }, { w: 1920, h: 1080, label: "Statement" }, { w: 1920, h: 1080, label: "Closing" }] },
  illustration: { visual: "art", layout: "art", note: "3 spot illustrations, 1200 × 1200 px, PNG, flat vector style, brand palette only, no text.",
    brief: "Spot illustrations in one consistent style for the website, onboarding and empty states.",
    frames: [{ w: 1200, h: 1200, label: "Illustration 1" }, { w: 1200, h: 1200, label: "Illustration 2" }, { w: 1200, h: 1200, label: "Illustration 3" }] },
  newsletter: { visual: "photo", layout: "poster", note: "Email header 1200 × 600 px (shown at 600 px wide, @2x), PNG, logo top left, headline max 2 lines.",
    brief: "The header image of the brand's email newsletter.",
    frames: [{ w: 1200, h: 600, label: "Newsletter header" }] },
  landing: { visual: "photo", layout: "slide", note: "Hero section, desktop 1440 × 900 px and mobile 390 × 844 px, PNG, headline max 2 lines, logo top left.",
    brief: "The first screen of the marketing landing page: the promise in one line over a strong brand image.",
    frames: [{ w: 1440, h: 900, label: "Desktop hero" }, { w: 390, h: 844, label: "Mobile hero" }] },
  banners: { visual: "photo", layout: "poster", note: "3 web banners: 1200 × 628 (link preview / LinkedIn), 1080 × 1080 (square), 300 × 250 (medium rectangle), PNG, under 150 KB each when exported.",
    brief: "Paid and organic web banners; must read in one second.",
    frames: [{ w: 1200, h: 628, label: "1200 × 628" }, { w: 1080, h: 1080, label: "1080 × 1080" }, { w: 300, h: 250, label: "300 × 250" }] },
  appstore: { visual: "ui", layout: "store", note: "3 screenshots, 1290 × 2796 px (iPhone 6.7\"), PNG, no transparency. Headline in the top third, app screen below, 90 px safe margins.",
    brief: "App Store screenshots: each shows one benefit with the app screen that delivers it.",
    frames: [{ w: 1290, h: 2796, label: "Screenshot 1" }, { w: 1290, h: 2796, label: "Screenshot 2" }, { w: 1290, h: 2796, label: "Screenshot 3" }] },
  transactional: { visual: "scene", layout: "scene", note: "1 mockup, 1600 × 1200 px (4:3), PNG: a receipt email and a welcome email on two phones.",
    brief: "Transactional emails (receipt and welcome) shown on phones, so the team sees the system in use.",
    frames: [{ w: 1600, h: 1200, label: "Emails on phones" }] },
  webinar: { visual: "photo", layout: "slide", note: "2 slides, 1920 × 1080 px (16:9), PNG: title slide and section slide, 96 px margins.",
    brief: "Webinar slides: title with the session name, section divider.",
    frames: [{ w: 1920, h: 1080, label: "Title slide" }, { w: 1920, h: 1080, label: "Section slide" }] },
  stand: { visual: "scene", layout: "scene", note: "1 visualisation, 2400 × 1600 px (3:2), PNG: 3 × 3 m booth, back wall, counter, logo at eye level.",
    brief: "A conference stand: backdrop wall with the logo and one line, a counter, simple lighting.",
    frames: [{ w: 2400, h: 1600, label: "Stand" }] },
  merch: { visual: "scene", layout: "scene", note: "1 flat lay, 2000 × 2000 px (1:1), PNG: t-shirt and hoodie, logo chest print max 10 cm wide.",
    brief: "Merch for the team and community: a t-shirt and a hoodie with the logo, flat lay.",
    frames: [{ w: 2000, h: 2000, label: "Merch flat lay" }] },
  stickers: { visual: "scene", layout: "scene", note: "1 sticker sheet, 2000 × 2000 px (1:1), PNG: 6 die-cut stickers, 3 mm white border.",
    brief: "A sticker pack: the logo, the mark alone and short brand phrases as die-cut stickers.",
    frames: [{ w: 2000, h: 2000, label: "Sticker sheet" }] },
  poster: { visual: "photo", layout: "poster", note: "Poster 50 × 70 cm, artwork 1200 × 1680 px, PNG, headline top, logo bottom left.",
    brief: "A street poster for the brand campaign.",
    frames: [{ w: 1200, h: 1680, label: "Poster" }] },
  card: { visual: "none", layout: "card", note: "Business card 85 × 55 mm at 300 dpi (1004 × 650 px) plus 3 mm bleed, front and back, PNG.",
    brief: "Business cards.",
    frames: [{ w: 1075, h: 721, label: "Front" }, { w: 1075, h: 721, label: "Back" }] },
};
