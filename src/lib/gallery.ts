// Static media-gallery albums for the ICAR-style Media Gallery.
//
// Photos are the editorial images already in /public/images — served from the
// app's own origin, so no storage migration, no remote hosts and no
// next/image remotePatterns changes. Videos are NOT stored here: they come
// from LiveClass.recordingUrl at request time (src/app/gallery/page.tsx) and
// render as styled external-link cards, so no YouTube thumbnail ever enters
// the image pipeline.

export type GalleryPhoto = {
  src: string;
  alt: string;
  caption?: string;
};

export type GalleryAlbum = {
  id: string;
  title: string;
  description: string;
  photos: GalleryPhoto[];
};

export const GALLERY_ALBUMS: GalleryAlbum[] = [
  {
    id: "livestock",
    title: "Livestock",
    description: "The animals our syllabus is built around",
    photos: [
      { src: "/images/hero-cow.webp", alt: "Cow portrait", caption: "Cattle" },
      { src: "/images/hero-zebu.webp", alt: "Zebu (humped cattle) portrait", caption: "Zebu" },
      { src: "/images/hero-buffalo.webp", alt: "Water buffalo portrait", caption: "Buffalo" },
      { src: "/images/hero-goat.webp", alt: "Goat portrait", caption: "Goat" },
      { src: "/images/hero-sheep.webp", alt: "Sheep portrait", caption: "Sheep" },
      { src: "/images/hero-horse.webp", alt: "Horse portrait", caption: "Horse" },
    ],
  },
  {
    id: "companion",
    title: "Companion Animals",
    description: "Dogs, cats and birds from the homepage",
    photos: [
      { src: "/images/hero-dog.webp", alt: "Dog portrait", caption: "Dog" },
      { src: "/images/hero-cat.webp", alt: "Cat portrait", caption: "Cat" },
      { src: "/images/hero-bird.webp", alt: "Bird portrait", caption: "Bird" },
      { src: "/images/hero-slide-5.webp", alt: "Chocolate Labrador retriever licking its nose", caption: "Labrador" },
      { src: "/images/hero-slide-6.webp", alt: "Golden retriever standing in a bathtub", caption: "Bath time" },
      { src: "/images/hero-slide-7.webp", alt: "Chow chow wearing white sunglasses", caption: "Chow chow" },
      { src: "/images/hero-slide-8.webp", alt: "Spaniel-mix puppy rolling in the grass", caption: "Puppy" },
    ],
  },
  {
    id: "programmes",
    title: "Programmes",
    description: "Degree and diploma programme covers",
    photos: [
      { src: "/images/ahdp.webp", alt: "Veterinary students training with livestock", caption: "A.H.D.P." },
      { src: "/images/bvsc.webp", alt: "B.V.Sc & A.H. programme cover", caption: "B.V.Sc & A.H." },
      { src: "/images/mvsc.webp", alt: "M.V.Sc programme cover", caption: "M.V.Sc" },
      { src: "/images/phd.webp", alt: "Ph.D programme cover", caption: "Ph.D" },
    ],
  },
  {
    id: "platform",
    title: "People & Platform",
    description: "Faculty, features and the people behind VetAcademia",
    photos: [
      { src: "/images/hero-vet-v2.webp", alt: "Veterinarian caring for cattle on a farm", caption: "In the field" },
      { src: "/images/hero-vet.webp", alt: "Woman gently petting a tabby cat", caption: "Companion care" },
      { src: "/images/ashok-baindha.webp", alt: "Dr. Ashok Baindha, Founder and Director of VetAcademia", caption: "Dr. Ashok Baindha" },
      { src: "/images/features-experts.webp", alt: "Feature illustration — expert consultation", caption: "Expert Consultation" },
      { src: "/images/features-mocktest.webp", alt: "Feature illustration — mock tests with rank analytics", caption: "Mock Tests" },
      { src: "/images/features-study.webp", alt: "Feature illustration — study materials", caption: "Study Materials" },
    ],
  },
  {
    id: "courses",
    title: "Course Covers",
    description: "Cover art from the course catalog",
    photos: [
      { src: "/images/courses/vmc-502-gram-stain.webp", alt: "Course cover — Gram Stain (VMC-502)", caption: "Gram Stain — VMC-502" },
      { src: "/images/courses/vmc-503-sars-cov.webp", alt: "Course cover — SARS-CoV (VMC-503)", caption: "SARS-CoV — VMC-503" },
      { src: "/images/courses/vmc-504-fmdv.webp", alt: "Course cover — FMDV (VMC-504)", caption: "FMDV — VMC-504" },
      { src: "/images/courses/vmc-507-cattle-vaccination.webp", alt: "Course cover — Cattle Vaccination (VMC-507)", caption: "Cattle Vaccination — VMC-507" },
    ],
  },
];

export const GALLERY_PHOTO_COUNT = GALLERY_ALBUMS.reduce(
  (n, a) => n + a.photos.length,
  0
);

/** Six tiles the homepage Media Gallery section shows. */
export const GALLERY_FEATURED: GalleryPhoto[] = [
  { src: "/images/hero-vet-v2.webp", alt: "Veterinarian caring for cattle on a farm" },
  { src: "/images/hero-slide-7.webp", alt: "Chow chow wearing white sunglasses" },
  { src: "/images/hero-cow.webp", alt: "Cow portrait" },
  { src: "/images/ahdp.webp", alt: "Veterinary students training with livestock" },
  { src: "/images/hero-slide-8.webp", alt: "Spaniel-mix puppy rolling in the grass" },
  { src: "/images/features-mocktest.webp", alt: "Feature illustration — mock tests with rank analytics" },
];
