// ICAR AIEEA (PG) entrance syllabus — Code 13 (Veterinary Science) and
// Code 14 (Animal Sciences) — transcribed from the official
// "Syllabus AIEEA (PG)" document (pages 9–10), the same source as the
// downloadable PDF twin. Kept as static data so the syllabus page
// prerenders with no DB round-trip.
//
// The PDF is uploaded by scripts/upload-icar-pg-syllabus.mjs straight to R2
// under a content-addressed key with `Cache-Control: immutable` (infra rules
// 1 & 2) — bytes never pass through the Next.js server.

/** Public CDN URL of the official PDF (Code 13 + Code 14, 3 pages). */
export const ICAR_PG_SYLLABUS_PDF_URL =
  "https://media.vetacademia.in/syllabus/icar-aieea-pg/code13-code14-f15ffc98c39f.pdf";

export type SyllabusUnit = {
  /** Normalised display label — the source alternates "UNIT-I" / "UNIT III". */
  label: string;
  paragraphs: string[];
};

export type SyllabusGroup = {
  /** "Code 13" / "Code 14" — the official ICAR subject-group codes. */
  code: string;
  title: string;
  subSubjects: string[];
  units: SyllabusUnit[];
};

export const ICAR_PG_SYLLABUS: SyllabusGroup[] = [
  {
    code: "Code 13",
    title: "Veterinary Science",
    subSubjects: [
      "13.1: Veterinary Anatomy",
      "13.2: Animal Reproduction, Gynaecology and Obstetrics",
      "13.3: Vety. Medicine",
      "13.4: Veterinary Parasitology",
      "13.5: Veterinary Pharmacology and Toxicology",
      "13.6: Veterinary Pathology",
      "13.7: Veterinary Microbiology",
      "13.8: Veterinary Surgery & Radiology",
      "13.9: Veterinary Public Health & Epidemiology",
    ],
    units: [
      {
        label: "UNIT I",
        paragraphs: [
          "Structure of cells, cell organelles, chromosome structure and functions, cell growth, division and differentiation and functions. Structure and function of basic tissues-epithelium, connective tissue, muscle and nervous tissue. Gross Morphology, Histology and physiology of mammalian organs and systems, major sense organs and receptors, circulatory system. Digestion in simple stomached animals, birds and fermentative digestion in ruminants, Kidney and its functions-respiratory system-animal behaviour- growth-influence of environment on animal production-biotechnology in animal production and reproduction- electrophysiology of different types of muscle fibres. Exocrine and endocrine glands, hormones and their functions, blood composition and function. Homeostasis, osmoregulation and blood clotting. Gametogenesis and development of urogenital organs. Boundaries of body cavities. Pleural and peritoneal reflections.",
        ],
      },
      {
        label: "UNIT II",
        paragraphs: [
          "Classification and growth characteristics of bacteria, important bacterial diseases of livestock and poultry, general characters, classification of important fungi. Nature of viruses, morphology and characteristics, viral immunity, important viral diseases of livestock and poultry. Viral vaccines. Antigen and antibody, antibody formation, immunity, allergy, anaphylaxis, hypersensitivity, immunoglobulins, complement system. Etiology of diseases and concept, extrinsic and intrinsic factors, inflammation, degeneration, necrosis, calcification, gangrene, death, atrophy, hypertrophy, benign and malignant tumours in domestic animals. General classification, morphology, life cycle of important parasites, important parasitic diseases (Helminths, Protozoa and Arthropods) of veterinary importance with respect to epidemiology, symptoms, pathogeneses, diagnosis, immunity and control.",
        ],
      },
      {
        label: "UNIT III",
        paragraphs: [
          "Clinical examination and diagnosis, Etiology, epidemiology, symptoms, diagnosis, prognosis, treatment and control of diseases affecting different body systems of various species of domestic animals, epidemiology—aims, objectives, ecological concepts and applications. General surgical principles and management of surgical cases. Types, administration and effects of anaesthesia. Principles and use of radiological techniques in the diagnosis of animal diseases.",
          "Estrus and estrus cycle in domestic animals, Synchronization of estrus, fertilization, pregnancy diagnosis, parturition, management of postpartum complications dystokias and its management, fertility, infertility and its management, artificial insemination.",
        ],
      },
      {
        label: "UNIT IV",
        paragraphs: [
          "Zoonotic diseases through milk and meat, Zoo animal health. Source and nature of drugs, pharmacokinetics, Chemotherapy-sulpha drugs, antibiotics, mechanism and problem of drug resistance. Drug allergy, important poisonous plants, toxicity of important agro-chemicals and their detoxification, drugs action on different body systems.",
        ],
      },
    ],
  },
  {
    code: "Code 14",
    title: "Animal Sciences",
    subSubjects: [
      "14.1: Animal Genetics & Breeding",
      "14.2: Animal Nutrition",
      "14.3: Veterinary Physiology",
      "14.4: Livestock Production and Management",
      "14.5: Livestock Products Technology",
      "14.6: Poultry Science",
      "14.7: Veterinary Extension Education",
    ],
    units: [
      {
        label: "UNIT I",
        paragraphs: [
          "Principles of animal genetics, cell structure and multiplication. Mendel’s laws, principles of population genetics, concept of heredity, heterosis and mutation, principles of evolution, principles of molecular genetics, genetic code, quantitative and qualitative traits. Selection of breeding methods in livestock and poultry. Population statistics of livestock.",
        ],
      },
      {
        label: "UNIT II",
        paragraphs: [
          "General nutrition, proximate principles, carbohydrates, proteins and fats their digestion and metabolism in ruminants and non-ruminants. Energy partition- measures of protein quality. Water, minerals, vitamins and additives, feeds and fodders and their classification. Common anti-nutritional factors and unconventional feeds. Hay and silage making. Grinding, chaffing, pelleting, roasting, feed block. Feed formulation principles. Digestion-control motility and secretion of alimentary tract. Mechanism, natural and chemical control of respiration, gaseous exchange and transport, high altitude living, physiology of work and exercise. Cardiac cycle, natural control of cardiovascular system. Smooth and skeletal muscle contraction. Blood coagulation. Physiology of immune system. Male and female reproduction including artificial insemination, in-vitro fertilization, cryo-preservation. Excretory system.",
        ],
      },
      {
        label: "UNIT III",
        paragraphs: [
          "General concepts of livestock production and management, status of dairy and poultry industry, impact of livestock farming in Indian agriculture. Livestock housing, production and reproduction management, lactation management, breeding programmes for livestock and poultry. Composition, quality control and preservation of livestock products, methods of processing and storage livestock products. International Trade/WTO/IPR issues related to livestock products.",
        ],
      },
      {
        label: "UNIT IV",
        paragraphs: [
          "Concept of sociology, differences between rural, tribal and urban communities, social change, factors of change. Principles and steps of extension education, community development– aims, objectives, organizational set up and concept evolution of extension in India, extension teaching methods. Role of livestock in economy. Identifying social taboos, social differences, obstacles in the way of organizing developmental programmes. Concept of marketing, principles of co-operative societies, animal husbandry development planning and programme, key village scheme, ICDD, Gosadan, Goshala, Role of Gram Panchayat in livestock development. Basics of statistics, data analysis and computational techniques.",
        ],
      },
    ],
  },
];
