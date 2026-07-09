import {
  commonToolRepairRecommendations,
  type ToolRepairRecommendation,
  uniqueToolRepairRecommendations,
} from "./tool-repair-recommendations";

export type SocialImageSizeSlot = {
  id: string;
  label: string;
  width: number;
  height: number;
  note: string;
  sourceLabel: string;
  tolerancePercent?: number;
};

export type SocialImageSizeReference = {
  label: string;
  url: string;
  description: string;
};

export type SocialImageSizePlatform = {
  slug: string;
  name: string;
  shortName: string;
  primaryKeyword: string;
  relatedKeywords: string[];
  cardDescription: string;
  intro: [string, string];
  helperNoun: string;
  sourceSummary: string;
  slots: SocialImageSizeSlot[];
  references: SocialImageSizeReference[];
};

export type SocialImageSizeSupportedFileType = {
  extension: string;
  label: string;
  mimeTypes: string[];
  notes: string;
};

export type SocialImageSizeInput = {
  fileName: string;
  fileSize: number;
  fileType: string;
  width: number;
  height: number;
};

export type SocialImageSizeFitStatus =
  | "exact"
  | "ready"
  | "low-resolution"
  | "crop-risk"
  | "wrong-aspect";

export type SocialImageSizeFit = {
  aspectDeltaPercent: number;
  heightDelta: number;
  scaleFactor: number;
  score: number;
  slot: SocialImageSizeSlot;
  status: SocialImageSizeFitStatus;
  widthDelta: number;
};

export type SocialImageSizeAnalysis = {
  aspectRatio: number;
  bestFit: SocialImageSizeFit;
  fits: SocialImageSizeFit[];
  input: SocialImageSizeInput;
  orientation: "landscape" | "portrait" | "square";
};

const defaultAspectTolerancePercent = 1.5;
const closeAspectTolerancePercent = 8;

export const socialImageSizeSupportedFileTypes: SocialImageSizeSupportedFileType[] =
  [
    {
      extension: ".jpg",
      label: "JPG image",
      mimeTypes: ["image/jpeg"],
      notes: "Common format for social post photos and ad creative.",
    },
    {
      extension: ".jpeg",
      label: "JPEG image",
      mimeTypes: ["image/jpeg"],
      notes: "Same browser-local dimension handling as JPG files.",
    },
    {
      extension: ".png",
      label: "PNG image",
      mimeTypes: ["image/png"],
      notes:
        "Useful for logos, graphics, UI screenshots, and text-heavy images.",
    },
    {
      extension: ".webp",
      label: "WebP image",
      mimeTypes: ["image/webp"],
      notes:
        "Modern web image format accepted by some platforms and CMS workflows.",
    },
    {
      extension: ".avif",
      label: "AVIF image",
      mimeTypes: ["image/avif"],
      notes: "Checked when the browser can decode AVIF images.",
    },
    {
      extension: ".gif",
      label: "GIF image",
      mimeTypes: ["image/gif"],
      notes:
        "Dimension check uses the decoded image dimensions; animation is not analyzed.",
    },
    {
      extension: ".bmp",
      label: "BMP image",
      mimeTypes: ["image/bmp"],
      notes: "Accepted when the browser can decode the bitmap.",
    },
  ];

export const socialImageSizePlatforms: SocialImageSizePlatform[] = [
  {
    slug: "instagram-image-size-checker",
    name: "Instagram Image Size Checker",
    shortName: "Instagram",
    primaryKeyword: "Instagram image size checker",
    relatedKeywords: [
      "instagram post size checker",
      "instagram story size checker",
      "instagram reel cover size",
      "instagram photo dimensions",
    ],
    cardDescription:
      "Check whether an image fits Instagram feed, profile, story, reel, and landscape placement dimensions.",
    intro: [
      "Instagram Image Size Checker checks your image against Instagram feed, profile, story, reel, square, portrait, and landscape dimensions.",
      "Instagram post size checker results show the closest placement, aspect-ratio risk, resolution gaps, and whether the file is ready or likely to crop.",
    ],
    helperNoun: "Instagram placements",
    sourceSummary:
      "Instagram's help center defines supported feed-photo width and aspect-ratio bounds, while social publishing references commonly use 1080 px-wide feed and 1080 x 1920 full-screen defaults.",
    slots: [
      slot(
        "profile-photo",
        "Profile photo",
        320,
        320,
        "Square upload displayed as a circle; keep faces and logos centered.",
        "Instagram profile convention"
      ),
      slot(
        "feed-square",
        "Feed square",
        1080,
        1080,
        "Safe square feed and carousel image size.",
        "Instagram feed convention"
      ),
      slot(
        "feed-portrait",
        "Feed portrait",
        1080,
        1350,
        "Common 4:5 portrait feed format for more mobile screen space.",
        "Instagram feed convention"
      ),
      slot(
        "feed-landscape",
        "Feed landscape",
        1080,
        566,
        "Wide 1.91:1 feed image size.",
        "Instagram Help"
      ),
      slot(
        "story-reel",
        "Story or Reel cover",
        1080,
        1920,
        "Full-screen 9:16 vertical canvas.",
        "Buffer Instagram size guide"
      ),
    ],
    references: [
      {
        label: "Instagram Help image resolution",
        url: "https://www.facebook.com/help/instagram/1631821640426723?locale=en_GB",
        description:
          "Instagram Help Center page describing shared-photo width and aspect-ratio handling.",
      },
      {
        label: "Buffer Instagram image size guide",
        url: "https://buffer.com/resources/instagram-image-size/",
        description:
          "Current publishing guide for Instagram feed, story, reel, and profile image dimensions.",
      },
    ],
  },
  {
    slug: "facebook-image-size-checker",
    name: "Facebook Image Size Checker",
    shortName: "Facebook",
    primaryKeyword: "Facebook image size checker",
    relatedKeywords: [
      "facebook post size checker",
      "facebook cover photo size checker",
      "facebook story image size",
      "facebook link image dimensions",
    ],
    cardDescription:
      "Check whether an image fits Facebook profile, cover, feed, link preview, story, and reel dimensions.",
    intro: [
      "Facebook Image Size Checker checks your image against Facebook cover, profile, feed, link preview, story, and reel dimensions.",
      "Facebook post size checker results show which placement fits best, whether the aspect ratio is safe, and what resize or crop is needed.",
    ],
    helperNoun: "Facebook placements",
    sourceSummary:
      "Facebook Help documents cover-photo upload requirements, while Meta placement guidance and social publishing references distinguish feed, link, story, and reel aspect ratios.",
    slots: [
      slot(
        "profile-photo",
        "Profile photo",
        320,
        320,
        "Square profile artwork; the visible result is often circular.",
        "Facebook profile convention"
      ),
      slot(
        "personal-cover",
        "Personal cover photo",
        851,
        315,
        "Classic wide profile cover target.",
        "Facebook cover convention"
      ),
      slot(
        "feed-square",
        "Feed square",
        1080,
        1080,
        "Flexible square feed creative.",
        "Meta placement convention"
      ),
      slot(
        "feed-portrait",
        "Feed portrait",
        1080,
        1350,
        "Mobile-friendly 4:5 feed creative.",
        "Meta placement convention"
      ),
      slot(
        "link-preview",
        "Link preview image",
        1200,
        630,
        "Open Graph and link preview landscape image.",
        "Buffer social image guide"
      ),
      slot(
        "story-reel",
        "Story or Reel",
        1080,
        1920,
        "Full-screen 9:16 vertical story and reel canvas.",
        "Meta placement convention"
      ),
    ],
    references: [
      {
        label: "Facebook Help cover photo",
        url: "https://www.facebook.com/help/494434104013415/",
        description:
          "Facebook Help Center page for profile cover photo upload behavior and minimum width.",
      },
      {
        label: "Buffer social media image sizes",
        url: "https://buffer.com/resources/social-media-image-sizes/",
        description:
          "Current social image size guide covering Facebook post, story, profile, cover, and link dimensions.",
      },
    ],
  },
  {
    slug: "x-twitter-image-size-checker",
    name: "X (Twitter) Image Size Checker",
    shortName: "X (Twitter)",
    primaryKeyword: "X Twitter image size checker",
    relatedKeywords: [
      "twitter image size checker",
      "x header size checker",
      "twitter post image dimensions",
      "x profile photo size",
    ],
    cardDescription:
      "Check whether an image fits X/Twitter profile, header, timeline post, square, and link-card sizes.",
    intro: [
      "X (Twitter) Image Size Checker checks your image against X profile, header, timeline, square post, and link-card dimensions.",
      "Twitter image size checker results show if a banner, avatar, or post image is ready, under-sized, or likely to crop in the feed.",
    ],
    helperNoun: "X/Twitter placements",
    sourceSummary:
      "X Help lists official profile and header recommendations; timeline and link-card sizes come from current social publishing practice.",
    slots: [
      slot(
        "profile-photo",
        "Profile photo",
        400,
        400,
        "Square avatar; X displays it as a circle.",
        "X Help"
      ),
      slot(
        "header-photo",
        "Header photo",
        1500,
        500,
        "Wide 3:1 banner at the top of the profile.",
        "X Help"
      ),
      slot(
        "single-image-landscape",
        "Single image post",
        1200,
        675,
        "Common 16:9 timeline image target.",
        "Social publishing convention"
      ),
      slot(
        "single-image-square",
        "Square post",
        1200,
        1200,
        "Square timeline image target.",
        "Social publishing convention"
      ),
      slot(
        "link-card",
        "Link card image",
        1200,
        628,
        "Wide 1.91:1 link preview image.",
        "Open Graph convention"
      ),
    ],
    references: [
      {
        label: "X Help profile customization",
        url: "https://help.x.com/articles/166743",
        description:
          "X Help page listing recommended profile photo and header photo dimensions.",
      },
      {
        label: "Buffer social media image sizes",
        url: "https://buffer.com/resources/social-media-image-sizes/",
        description:
          "Current social image size guide covering X/Twitter post image patterns.",
      },
    ],
  },
  {
    slug: "linkedin-image-size-checker",
    name: "LinkedIn Image Size Checker",
    shortName: "LinkedIn",
    primaryKeyword: "LinkedIn image size checker",
    relatedKeywords: [
      "linkedin post size checker",
      "linkedin banner size checker",
      "linkedin company logo dimensions",
      "linkedin image specs",
    ],
    cardDescription:
      "Check whether an image fits LinkedIn Page logo, cover, Life tab, company photo, and post image specs.",
    intro: [
      "LinkedIn Image Size Checker checks your image against LinkedIn Page logo, cover, Life tab, company photo, and post image dimensions.",
      "LinkedIn post size checker results compare your file to recommended Page and feed specs so you can avoid blurry banners, cropped logos, and weak link previews.",
    ],
    helperNoun: "LinkedIn placements",
    sourceSummary:
      "LinkedIn Help publishes Page and Career Page image specifications, including recommended logo, cover, Life tab, company photo, and URL post image dimensions.",
    slots: [
      slot(
        "page-logo",
        "Page logo",
        400,
        400,
        "Recommended company Page logo size.",
        "LinkedIn Help"
      ),
      slot(
        "page-cover",
        "Page cover image",
        4200,
        700,
        "Recommended LinkedIn Page cover image.",
        "LinkedIn Help"
      ),
      slot(
        "life-main",
        "Life tab main image",
        1128,
        376,
        "Main image for enhanced Career Pages.",
        "LinkedIn Help"
      ),
      slot(
        "life-custom",
        "Life custom module",
        502,
        282,
        "Custom module image for Career Pages.",
        "LinkedIn Help"
      ),
      slot(
        "company-photo",
        "Company photo",
        900,
        600,
        "Recommended company photo module image.",
        "LinkedIn Help"
      ),
      slot(
        "url-post",
        "URL post image",
        1200,
        627,
        "Recommended 1.91:1 image for Page posts with a URL.",
        "LinkedIn Help"
      ),
    ],
    references: [
      {
        label: "LinkedIn Page image specifications",
        url: "https://www.linkedin.com/help/linkedin/answer/a563309",
        description:
          "LinkedIn Help page with recommended image specifications for Pages and Career Pages.",
      },
      {
        label: "Buffer social media image sizes",
        url: "https://buffer.com/resources/social-media-image-sizes/",
        description:
          "Current social image size guide covering LinkedIn post and profile image usage.",
      },
    ],
  },
  {
    slug: "tiktok-image-size-checker",
    name: "TikTok Image Size Checker",
    shortName: "TikTok",
    primaryKeyword: "TikTok image size checker",
    relatedKeywords: [
      "tiktok carousel image size",
      "tiktok image ad specs",
      "tiktok profile photo size",
      "tiktok vertical image dimensions",
    ],
    cardDescription:
      "Check whether an image fits TikTok vertical, horizontal, square, carousel, and profile image dimensions.",
    intro: [
      "TikTok Image Size Checker checks your image against TikTok vertical, horizontal, square, carousel, and profile image dimensions.",
      "TikTok image ad specs results show whether a creative fits 9:16, 16:9, 1:1, and carousel targets before you upload or brief a designer.",
    ],
    helperNoun: "TikTok placements",
    sourceSummary:
      "TikTok Ads Manager documents image creative dimensions for app bundle image ads and carousel image ads, including vertical, horizontal, and square requirements.",
    slots: [
      slot(
        "vertical-image",
        "Vertical image",
        720,
        1280,
        "Minimum 9:16 image creative size for TikTok image ads.",
        "TikTok Ads Manager"
      ),
      slot(
        "horizontal-image",
        "Horizontal image",
        1280,
        720,
        "Minimum 16:9 image creative size.",
        "TikTok Ads Manager"
      ),
      slot(
        "square-image",
        "Square image",
        640,
        640,
        "Minimum 1:1 image creative size.",
        "TikTok Ads Manager"
      ),
      slot(
        "carousel-horizontal",
        "Carousel horizontal",
        1200,
        628,
        "Carousel image horizontal resolution.",
        "TikTok carousel specs"
      ),
      slot(
        "profile-photo",
        "Profile photo",
        200,
        200,
        "Practical square profile image target.",
        "Social publishing convention"
      ),
    ],
    references: [
      {
        label: "TikTok image ad specifications",
        url: "https://ads.tiktok.com/help/article/image-ads-specification?lang=en",
        description:
          "TikTok Ads Manager Help page listing image creative ratios, minimum dimensions, formats, and file size.",
      },
      {
        label: "TikTok carousel specifications",
        url: "https://ads.tiktok.com/help/article/specifications-for-carousel-ads?lang=en",
        description:
          "TikTok Ads Manager Help page listing carousel image resolutions and format requirements.",
      },
    ],
  },
  {
    slug: "youtube-image-size-checker",
    name: "YouTube Image Size Checker",
    shortName: "YouTube",
    primaryKeyword: "YouTube image size checker",
    relatedKeywords: [
      "youtube thumbnail size checker",
      "youtube banner size checker",
      "youtube channel art dimensions",
      "youtube profile picture size",
    ],
    cardDescription:
      "Check whether an image fits YouTube thumbnail, podcast thumbnail, channel banner, minimum banner, and profile picture sizes.",
    intro: [
      "YouTube Image Size Checker checks your image against YouTube thumbnail, podcast thumbnail, channel banner, minimum banner, and profile picture dimensions.",
      "YouTube thumbnail size checker results show if your file is large enough, has the right 16:9 or square ratio, and fits channel branding guidance.",
    ],
    helperNoun: "YouTube placements",
    sourceSummary:
      "YouTube Help recommends 1280 x 720 thumbnails, 1280 x 1280 podcast thumbnails, and channel banners at 2560 x 1440 with a 2048 x 1152 minimum.",
    slots: [
      slot(
        "video-thumbnail",
        "Video thumbnail",
        1280,
        720,
        "Recommended 16:9 custom video thumbnail.",
        "YouTube Help"
      ),
      slot(
        "podcast-thumbnail",
        "Podcast thumbnail",
        1280,
        1280,
        "Recommended 1:1 podcast playlist thumbnail.",
        "YouTube Help"
      ),
      slot(
        "channel-banner",
        "Channel banner",
        2560,
        1440,
        "Recommended banner image for best display across devices.",
        "YouTube Help"
      ),
      slot(
        "minimum-banner",
        "Minimum banner upload",
        2048,
        1152,
        "Minimum 16:9 upload dimension for channel banners.",
        "YouTube Help"
      ),
      slot(
        "profile-picture",
        "Profile picture",
        800,
        800,
        "Practical square channel profile picture target.",
        "Social publishing convention"
      ),
    ],
    references: [
      {
        label: "YouTube thumbnail help",
        url: "https://support.google.com/youtube/answer/72431?hl=en",
        description:
          "YouTube Help page listing recommended custom thumbnail resolution, aspect ratio, format, and file size.",
      },
      {
        label: "YouTube channel banner help",
        url: "https://support.google.com/youtube/answer/10456525?hl=en",
        description:
          "YouTube Help page listing banner minimum dimensions, safe area, and recommended banner dimensions.",
      },
    ],
  },
  {
    slug: "pinterest-image-size-checker",
    name: "Pinterest Image Size Checker",
    shortName: "Pinterest",
    primaryKeyword: "Pinterest image size checker",
    relatedKeywords: [
      "pinterest pin size checker",
      "pinterest 2:3 image size",
      "pinterest ad specs",
      "pinterest profile photo size",
    ],
    cardDescription:
      "Check whether an image fits Pinterest standard Pin, square Pin, profile, board cover, and full-bleed image dimensions.",
    intro: [
      "Pinterest Image Size Checker checks your image against Pinterest standard Pin, square Pin, profile, board cover, and full-bleed image dimensions.",
      "Pinterest pin size checker results focus on the 2:3 ratio and show when an image may be cropped in feeds or needs more resolution.",
    ],
    helperNoun: "Pinterest placements",
    sourceSummary:
      "Pinterest Business Help recommends 2:3 standard image ads at 1000 x 1500 and notes that taller ratios may be cut off in feeds.",
    slots: [
      slot(
        "standard-pin",
        "Standard Pin",
        1000,
        1500,
        "Recommended 2:3 Pin and standard image ad size.",
        "Pinterest Business Help"
      ),
      slot(
        "square-pin",
        "Square Pin",
        1000,
        1000,
        "Square Pin or product-style creative target.",
        "Pinterest publishing convention"
      ),
      slot(
        "profile-photo",
        "Profile photo",
        165,
        165,
        "Practical square profile photo target.",
        "Buffer social guide"
      ),
      slot(
        "board-cover",
        "Board cover",
        600,
        600,
        "Square board cover target.",
        "Social publishing convention"
      ),
      slot(
        "full-bleed",
        "Full-bleed image",
        1000,
        1500,
        "Full-bleed image recommendation from Pinterest specs.",
        "Pinterest Business Help"
      ),
    ],
    references: [
      {
        label: "Pinterest product specs",
        url: "https://help.pinterest.com/en/business/article/pinterest-product-specs",
        description:
          "Pinterest Business Help page listing standard image ad ratios, file types, file sizes, and 1000 x 1500 recommendation.",
      },
      {
        label: "Buffer social media image sizes",
        url: "https://buffer.com/resources/social-media-image-sizes/",
        description:
          "Current social image size guide covering Pinterest profile, Pin, and board image usage.",
      },
    ],
  },
  {
    slug: "snapchat-image-size-checker",
    name: "Snapchat Image Size Checker",
    shortName: "Snapchat",
    primaryKeyword: "Snapchat image size checker",
    relatedKeywords: [
      "snapchat story size checker",
      "snapchat ad image size",
      "snapchat spotlight dimensions",
      "snapchat profile picture size",
    ],
    cardDescription:
      "Check whether an image fits Snapchat story, ad, Spotlight, collection tile, story tile, and profile dimensions.",
    intro: [
      "Snapchat Image Size Checker checks your image against Snapchat story, ad, Spotlight, collection tile, story tile, and profile dimensions.",
      "Snapchat ad image size results show whether a creative fits the 9:16 full-screen canvas or needs resizing before upload.",
    ],
    helperNoun: "Snapchat placements",
    sourceSummary:
      "Snapchat full-screen creative is commonly built as a 1080 x 1920 9:16 canvas, with additional square product tiles and Discover story tiles in specific ad workflows.",
    slots: [
      slot(
        "story-ad",
        "Story or Snap Ad",
        1080,
        1920,
        "Full-screen 9:16 image canvas.",
        "Snapchat ad specs"
      ),
      slot(
        "spotlight",
        "Spotlight",
        1080,
        1920,
        "Full-screen 9:16 Spotlight-style image target.",
        "Snapchat publishing convention"
      ),
      slot(
        "collection-tile",
        "Collection tile",
        800,
        800,
        "Square product tile used in collection-style ad layouts.",
        "Snapchat ad specs"
      ),
      slot(
        "story-tile",
        "Story tile",
        360,
        600,
        "Discover story tile image size.",
        "Snapchat ad specs"
      ),
      slot(
        "profile-picture",
        "Profile picture",
        320,
        320,
        "Practical square profile image target.",
        "Social publishing convention"
      ),
    ],
    references: [
      {
        label: "Snapchat ad specs overview",
        url: "https://businesshelp.snapchat.com/s/article/ads-specs",
        description:
          "Snapchat Business Help entry point for ad format and specification details.",
      },
      {
        label: "Snapchat ad size guide",
        url: "https://moda.app/resources/sizes/snapchat-ad",
        description:
          "Current Snapchat ad dimension reference summarizing 1080 x 1920, 9:16, and related image specs.",
      },
    ],
  },
  {
    slug: "reddit-image-size-checker",
    name: "Reddit Image Size Checker",
    shortName: "Reddit",
    primaryKeyword: "Reddit image size checker",
    relatedKeywords: [
      "reddit banner size checker",
      "reddit avatar image size",
      "reddit ad image dimensions",
      "reddit community banner size",
    ],
    cardDescription:
      "Check whether an image fits Reddit community banner, mobile banner, avatar, promoted post, and square ad dimensions.",
    intro: [
      "Reddit Image Size Checker checks your image against Reddit community banner, mobile banner, avatar, promoted post, and square ad dimensions.",
      "Reddit banner size checker results show whether a community image is wide enough and whether post or ad creative fits common feed ratios.",
    ],
    helperNoun: "Reddit placements",
    sourceSummary:
      "Reddit Help documents community banner image guidelines, and ad-spec references commonly use 1200 x 628, 1:1, and 4:5 image ad targets.",
    slots: [
      slot(
        "community-banner",
        "Community banner",
        1080,
        128,
        "Recommended community banner upload size.",
        "Reddit Help"
      ),
      slot(
        "desktop-banner-min",
        "Desktop banner minimum",
        1072,
        128,
        "Minimum desktop community banner guideline.",
        "Reddit Help"
      ),
      slot(
        "avatar",
        "Avatar or icon",
        256,
        256,
        "Square avatar or community icon target.",
        "Reddit convention"
      ),
      slot(
        "promoted-post",
        "Promoted post image",
        1200,
        628,
        "Wide promoted post or ad image target.",
        "Reddit ad specs"
      ),
      slot(
        "square-ad",
        "Square ad image",
        1080,
        1080,
        "Square feed creative target.",
        "Reddit ad convention"
      ),
    ],
    references: [
      {
        label: "Reddit Help banner",
        url: "https://support.reddithelp.com/hc/en-us/articles/15484339588884-Banner",
        description:
          "Reddit Help page listing community banner upload dimensions for desktop and mobile.",
      },
      {
        label: "Reddit promoted post image specs",
        url: "https://alladspecs.com/specs/reddit/promoted-post-image",
        description:
          "Ad-spec reference summarizing Reddit promoted post image dimensions and accepted ratios from official documentation.",
      },
    ],
  },
  {
    slug: "threads-image-size-checker",
    name: "Threads Image Size Checker",
    shortName: "Threads",
    primaryKeyword: "Threads image size checker",
    relatedKeywords: [
      "threads post image size",
      "threads profile picture size",
      "threads carousel image dimensions",
      "threads link preview image size",
    ],
    cardDescription:
      "Check whether an image fits Threads profile, portrait post, square post, landscape post, carousel, and link preview dimensions.",
    intro: [
      "Threads Image Size Checker checks your image against Threads profile, portrait post, square post, landscape post, carousel, and link preview dimensions.",
      "Threads post image size results show whether a visual is ready for Meta-style feed display or needs a crop, resize, or different aspect ratio.",
    ],
    helperNoun: "Threads placements",
    sourceSummary:
      "Threads image dimensions follow Meta and Instagram-like publishing patterns in current social media size references, with 4:5 portrait, 1:1 square, and 1.91:1 landscape being the key still-image targets.",
    slots: [
      slot(
        "profile-photo",
        "Profile photo",
        320,
        320,
        "Square profile image target.",
        "Threads publishing convention"
      ),
      slot(
        "portrait-post",
        "Portrait post",
        1080,
        1350,
        "4:5 feed-friendly portrait post.",
        "Threads publishing convention"
      ),
      slot(
        "square-post",
        "Square post",
        1080,
        1080,
        "Square post or carousel image.",
        "Threads publishing convention"
      ),
      slot(
        "landscape-post",
        "Landscape post",
        1080,
        608,
        "Wide landscape post target.",
        "Threads publishing convention"
      ),
      slot(
        "link-preview",
        "Link preview",
        1200,
        630,
        "Wide link preview image target.",
        "Open Graph convention"
      ),
    ],
    references: [
      {
        label: "Buffer social media image sizes",
        url: "https://buffer.com/resources/social-media-image-sizes/",
        description:
          "Current social image size guide covering Threads image dimensions alongside other major networks.",
      },
      {
        label: "Sprout Social image sizes guide",
        url: "https://sproutsocial.com/insights/social-media-image-sizes-guide/",
        description:
          "Current social media image size reference that includes Threads profile and post image guidance.",
      },
    ],
  },
];

const supportedByExtension = new Map(
  socialImageSizeSupportedFileTypes.map((fileType) => [
    fileType.extension,
    fileType,
  ])
);

const supportedByMimeType = new Map<string, SocialImageSizeSupportedFileType>();

for (const fileType of socialImageSizeSupportedFileTypes) {
  for (const mimeType of fileType.mimeTypes) {
    const key = mimeType.toLowerCase();
    if (!supportedByMimeType.has(key)) {
      supportedByMimeType.set(key, fileType);
    }
  }
}

export function getSocialImageSizeAcceptValue() {
  const extensions = socialImageSizeSupportedFileTypes.map(
    (fileType) => fileType.extension
  );
  const mimeTypes = socialImageSizeSupportedFileTypes.flatMap(
    (fileType) => fileType.mimeTypes
  );

  return Array.from(new Set([...extensions, ...mimeTypes])).join(",");
}

export function detectSocialImageSizeFileSupport(
  file: Pick<File, "name" | "type">
) {
  const extension = getFileExtension(file.name);
  const byExtension = extension
    ? supportedByExtension.get(extension)
    : undefined;
  const byMimeType = file.type
    ? supportedByMimeType.get(file.type.toLowerCase())
    : undefined;

  return byExtension ?? byMimeType;
}

export function getSocialImageSizePlatformBySlug(slug: string) {
  return socialImageSizePlatforms.find((platform) => platform.slug === slug);
}

export function isSocialImageSizeToolSlug(slug: string) {
  return Boolean(getSocialImageSizePlatformBySlug(slug));
}

export function analyzeSocialImageSize(
  platform: SocialImageSizePlatform,
  input: SocialImageSizeInput
): SocialImageSizeAnalysis {
  const aspectRatio = input.width / input.height;
  const orientation = getOrientation(input.width, input.height);
  const fits = platform.slots
    .map((slot) => analyzeSlot(slot, input))
    .sort((left, right) => right.score - left.score);
  const bestFit = fits[0];

  if (!bestFit) {
    throw new Error("No social image size slots are configured.");
  }

  return {
    aspectRatio,
    bestFit,
    fits,
    input,
    orientation,
  };
}

export function getSocialImageSizeStatusLabel(
  status: SocialImageSizeFitStatus
) {
  if (status === "exact") return "Exact";
  if (status === "ready") return "Ready";
  if (status === "low-resolution") return "Low resolution";
  if (status === "crop-risk") return "Crop risk";
  return "Wrong ratio";
}

export function getSocialImageSizeStatusTone(status: SocialImageSizeFitStatus) {
  if (status === "exact" || status === "ready") return "success" as const;
  if (status === "low-resolution" || status === "crop-risk") {
    return "warning" as const;
  }
  return "danger" as const;
}

export function getSocialImageSizeRecommendation(fit: SocialImageSizeFit) {
  if (fit.status === "exact") {
    return `Use as-is for ${fit.slot.label}.`;
  }

  if (fit.status === "ready") {
    return `The aspect ratio fits ${fit.slot.label}; export at ${fit.slot.width} x ${fit.slot.height} px for a predictable upload.`;
  }

  if (fit.status === "low-resolution") {
    return `Resize or re-export at least ${fit.slot.width} x ${fit.slot.height} px to avoid soft output.`;
  }

  if (fit.status === "crop-risk") {
    return `Crop to ${formatAspectRatio(
      fit.slot.width,
      fit.slot.height
    )} before upload for ${fit.slot.label}.`;
  }

  return `Create a separate ${fit.slot.width} x ${fit.slot.height} px version for ${fit.slot.label}.`;
}

export function getSocialImageSizeRepairRecommendations(
  analysis: SocialImageSizeAnalysis
): ToolRepairRecommendation[] {
  const status = analysis.bestFit.status;

  if (status === "exact") return [];

  if (status === "crop-risk" || status === "wrong-aspect") {
    return uniqueToolRepairRecommendations([
      commonToolRepairRecommendations.cropImageByPixels,
      commonToolRepairRecommendations.addPaddingToImage,
      commonToolRepairRecommendations.resizeImageByPixels,
    ]);
  }

  return [commonToolRepairRecommendations.resizeImageByPixels];
}

export function formatSocialImageAspectRatio(width: number, height: number) {
  return formatAspectRatio(width, height);
}

function slot(
  id: string,
  label: string,
  width: number,
  height: number,
  note: string,
  sourceLabel: string,
  tolerancePercent = defaultAspectTolerancePercent
): SocialImageSizeSlot {
  return {
    id,
    label,
    width,
    height,
    note,
    sourceLabel,
    tolerancePercent,
  };
}

function analyzeSlot(
  slot: SocialImageSizeSlot,
  input: SocialImageSizeInput
): SocialImageSizeFit {
  const targetAspect = slot.width / slot.height;
  const inputAspect = input.width / input.height;
  const tolerance = slot.tolerancePercent ?? defaultAspectTolerancePercent;
  const aspectDeltaPercent =
    (Math.abs(inputAspect - targetAspect) / targetAspect) * 100;
  const widthDelta = input.width - slot.width;
  const heightDelta = input.height - slot.height;
  const scaleFactor = Math.min(
    input.width / slot.width,
    input.height / slot.height
  );
  const exact = input.width === slot.width && input.height === slot.height;
  const aspectMatches = aspectDeltaPercent <= tolerance;
  const aspectClose = aspectDeltaPercent <= closeAspectTolerancePercent;
  const meetsResolution =
    input.width >= slot.width && input.height >= slot.height;
  let status: SocialImageSizeFitStatus;

  if (exact) {
    status = "exact";
  } else if (aspectMatches && meetsResolution) {
    status = "ready";
  } else if (aspectMatches) {
    status = "low-resolution";
  } else if (aspectClose) {
    status = "crop-risk";
  } else {
    status = "wrong-aspect";
  }

  return {
    aspectDeltaPercent,
    heightDelta,
    scaleFactor,
    score: getFitScore(status, aspectDeltaPercent, scaleFactor),
    slot,
    status,
    widthDelta,
  };
}

function getFitScore(
  status: SocialImageSizeFitStatus,
  aspectDeltaPercent: number,
  scaleFactor: number
) {
  const scalePenalty = Math.max(0, 1 - scaleFactor) * 15;

  if (status === "exact") return 100;
  if (status === "ready") return 92 - aspectDeltaPercent;
  if (status === "low-resolution")
    return 70 - aspectDeltaPercent - scalePenalty;
  if (status === "crop-risk") return 52 - aspectDeltaPercent;
  return Math.max(0, 28 - aspectDeltaPercent);
}

function getOrientation(width: number, height: number) {
  if (width === height) return "square";
  return width > height ? "landscape" : "portrait";
}

function getFileExtension(fileName: string) {
  const index = fileName.lastIndexOf(".");
  return index >= 0 ? fileName.slice(index).toLowerCase() : "";
}

function formatAspectRatio(width: number, height: number) {
  const divisor = greatestCommonDivisor(width, height);
  const simplifiedWidth = width / divisor;
  const simplifiedHeight = height / divisor;

  if (simplifiedWidth > 30 || simplifiedHeight > 30) {
    return `${formatDecimal(width / height)}:1`;
  }

  return `${simplifiedWidth}:${simplifiedHeight}`;
}

function greatestCommonDivisor(left: number, right: number): number {
  let a = Math.abs(left);
  let b = Math.abs(right);

  while (b > 0) {
    const next = b;
    b = a % b;
    a = next;
  }

  return a || 1;
}

function formatDecimal(value: number) {
  return value.toFixed(2).replace(/\.?0+$/, "");
}
