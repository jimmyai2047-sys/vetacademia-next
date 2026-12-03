// AICE JRF/SRF (PhD) entrance syllabus — Veterinary & Animal Science,
// subject codes 17–33 (selected) + 67, transcribed from the official
// "Syllabus AICE JRF_SRF (PhD) Veterinary and Animal Science" document
// (51 pages), the same source as the downloadable PDF twin. Kept as static
// data so the syllabus page prerenders with no DB round-trip.
//
// Source parsing (dedup of the PDF's doubled text layer, subject/unit split)
// lives with the transcription notes; re-run scripts/upload-icar-srf-syllabus.mjs
// for the PDF (content-addressed, idempotent — rules 1 & 2 in
// docs/infrastructure-and-cost-rules.md).
//
// Counts: 18 subjects, 186 units.

/** Public CDN URL of the official PDF (AICE JRF/SRF (PhD), 51 pages). */
export const ICAR_SRF_SYLLABUS_PDF_URL = "https://media.vetacademia.in/syllabus/icar-aice-srf-phd/vet-animal-science-308516000fc3.pdf";

export type SrfSyllabusUnit = {
  /** Unit number as printed ("Unit 1" … "Unit 15"). */
  num: number;
  /** Unit heading; empty in the source for Veterinary Biochemistry. */
  title: string;
  paragraphs: string[];
};

export type SrfSyllabusSubject = {
  /** Official ICAR subject code for AICE JRF/SRF (PhD). */
  code: string;
  title: string;
  units: SrfSyllabusUnit[];
};

export const ICAR_SRF_SYLLABUS: SrfSyllabusSubject[] = [
  {
    "code": "17",
    "title": "ANIMAL GENETICS & BREEDING",
    "units": [
      {
        "num": 1,
        "title": "Overview of Genetics",
        "paragraphs": ["History and development of genetics. Classic researches and pioneer scientists in genetics. Mendalism and its deviations. Chromosomes and heredity. Sex in relation to chromosomes and genes. Linkage and crossing over. Artificial transmutation of genes. Pleiotropy.Penetrance and expressivity. Multiple factor inheritance. Gene modifiers. Nonchromosomal genes and their inheritance, sex-linked, sex limited and sex influenced inheritance. Sex determination, Chromosomal aberrations. Mosaicism and chimerism."]
      },
      {
        "num": 2,
        "title": "Advanced Genetics",
        "paragraphs": ["Fine structure of chromosomes and chromosomal banding. Gene and mechanism of gene action. DNA replication. Central dogma. Protein synthesis. Genetic code and DNA cloning. Recombinant DNA technology. PCR. Gene banks. Split gene. Use of biotechnological tools in improving animal productivity. Application of immunogenetics. Biochemical polymorphism. Genetic polymorphism. Chromosomal studies in livestock improvement programmes. Development of clones in relation to animal productivity and maintaining biodiversity. Production of transgenic animals. Gene mixing for useful functions."]
      },
      {
        "num": 3,
        "title": "Overview of Breeding",
        "paragraphs": ["Brief history of domestication of livestock. Important breeds of livestock & poultry with special reference to economic characters. Evolution of genetic systems. Isolating mechanisms and origin of species / sub-species, their adaptation. Mating systems for different livestock and poultry. Genetic and phenotypic consequences and applications of inbreeding and out-breeding. Genetic basis of heterosis and its use. Diallele and polyallele crossing. Reciprocal and reciprocal- recurrent-selection. Combining ability. Developments in population and production of livestock and poultry in India. Status of Animal Genetic Resources in India."]
      },
      {
        "num": 4,
        "title": "Genetic Properties of Population",
        "paragraphs": ["Population Vs individual. Inheritance and continuity of population. Effective population size. Biodiversity. Description of animal population. Value and means; Average effect of gene and gene substitution. Components of total phenotypic variance of a population. Resemblances between relatives. Concept of heritability, repeatability; & phenotypic, genetic and environmental correlations. Methods of estimation, uses, possible biases and precision of estimates."]
      },
      {
        "num": 5,
        "title": "Population Genetics",
        "paragraphs": ["Gene and genotypic frequencies and factors affecting them. Hardy Weinberg Law and consequences of it. Prediction of selection response by different methods. Selection for threshold characters. Indirect selection and correlated response. Theoretical basis of change of population mean and variance on inbreeding and cross breeding. Genotype – environment interaction. Metric characters under natural selection. Quantitative trait loci and their applications. Marker- assisted selection."]
      },
      {
        "num": 6,
        "title": "Genetic Strategies",
        "paragraphs": ["Purpose-wise breeding strategies for livestock and poultry under different agro-climatic zones of India. Evaluation of past genetic improvement programmes for livestock and poultry in India. Bottlenecks in implementation of livestock breeding programmes in India. Evaluation and characterization of various indigenous breeds of livestock and poultry. Ex-situ and In-situ conservation of animal and poultry genetic resources. Development of new breeds / strains for better productivity in animals. Open nucleus breeding system in livestock improvement in India. Biotechnology and its role in improving animals and poultry production. Role of artificial insemination / frozen semen / embryo transfer / ONBS / MOET technology in animal breeding. Formulation of breeding programmes : Purpose-wise, breed-wise, region-wise for different species of livestock and poultry. Programmes for genetic improvement of non-descript livestock population of different species. Evaluation and current recommendations of cross breeding programmes of cattle, sheep and goat in India."]
      },
      {
        "num": 7,
        "title": "Selection & Selection Experiments",
        "paragraphs": ["Basis and methods of selection. Construction of selection indices. Different methods of sire evaluation. Selection differential and intensity of selection. Prediction of response. Improvement of response. Effect of selection on variance. Realised heritability. Long-term and short-term objectives of selections. Selection experiments in livestock and poultry. Role of control population in selection experiments. Selection for disease resistance and development of general and specific disease resistant strains / breeds. Purpose based selection and breeding of domestic animals and poultry. Genetic-slippage. Estimation of genetic divergence and its implications in livestock improvement programmes. Selection for better feed conversion efficiency in meat animals and poultry."]
      },
      {
        "num": 8,
        "title": "Genetic Laboratory Techniques",
        "paragraphs": ["Culturing Drosophila stock. Study of Drosophila with markers. Gene sequencing. Blood group typing. Karyotyping and chromosomal mapping. Gene mapping. Nucleic acid hybridization. Development of breed descriptors at molecular level for different livestock and poultry breeds. Biochemical polymorphism analyses – blood groups, transferrins, milk proteins. Collection and storage of samples for DNA fingerprinting; isolation and quantification of DNA from blood and semen; Restricted enzyme digestion of genome DNA, Analysis and transfer of DNA from agarose electrophoresis; Nucleic acid hybridization; Analysis of DNA fingerprinting, PCR-RFLP assay. Cryogenic preservation of animal germplasm."]
      },
      {
        "num": 9,
        "title": "Research Techniques for Quantitative Animal Genetics",
        "paragraphs": ["Use of computers in handling animal breeding data. Estimation of variances and covariances. Development of statistical models for analyses of breed data and to quantify environmental variance. Estimation of inbreeding and relationship. Estimation of inbreeding rate in a closed herd / flock. Estimation and interpretation of genetic and phenotypic parameters. Development of efficient selection programmes and procedures. Estimation of genetic gains. Designing and evaluation of breeding strategies like reciprocal recurrent selection, diallele and polyallele crossing. Designing field based progeny testing programmes. Development of efficient methods and traits for genetic evaluation of males under indigenous conditions. Data bank concept."]
      },
      {
        "num": 10,
        "title": "Laboratory Animal Breeding",
        "paragraphs": ["Laboratory animal species viz mice, rat, guinea pig, rabbit, dog and monkey – Their chromosome numbers – genome size – major genes. Physiological, nutritional, reproduction parameters, maintenance protocol – pedigree recording, planned mating. Selection and Mating methods /systems- monogamous, polygamous and others. Genetic control and monitoring- Record keeping-Ethics and legislation for management and use of laboratory animals. Nomenclature for different strains, inbred lines (SPF line, Knockout mice, etc.) – Animal model for human disease. Specific utility of different laboratory species for different requirements."]
      }
    ]
  },
  {
    "code": "18",
    "title": "ANIMAL NUTRITION",
    "units": [
      {
        "num": 1,
        "title": "Energy and Proteins",
        "paragraphs": ["Nutritional significance of carbohydrates, lipids and proteins. Cell-wall fractionation. Available energy from organic nutrients. Partitioning of dietary energy. Basal metabolic rate. Energy retention. Efficiency of energy utilization. Factors affecting energy utilization. Direct and indirect calorimetry. Dietary lipids - their digestion, absorption and metabolism. Essential fatty acids. Effect of dietary fat on milk and body composition. Proteins - digestion, absorption and utilization. Essential, critical amino and limiting acids. Protein evaluation. Metabolizable protein concept. Protein energy inter-relationship. Energetic of protein utilization for maintenance and different productive functions."]
      },
      {
        "num": 2,
        "title": "Minerals, Vitamins and Feed Additives",
        "paragraphs": ["Minerals: Classification of minerals, ultra trace elements, newer elements, occasionally possible elements, Physiological functions, Deficiency symptoms and toxicity - Inter-relationships - Synergism and antagonism - Requirements - Different sources and bio-availability - Role of chelated, nano and hydrated minerals. Vitamins: Physiological functions and co-enzyme role - Deficiency symptoms, hyper-vitaminosis. Requirements, Sources and vitamin analogues - Antivitamins –Relationship between mineral and vitamin functioning. Feed Additives: Feed additive regulations. Nutritional role. Prebiotics, Probiotics, synbiotics and eubiotics, phytochemicals other metabolic modifiers. Role of phyto-chemicals as growth promoters."]
      },
      {
        "num": 3,
        "title": "Rumen Eco-system and Functions",
        "paragraphs": ["Rumen and its environment. Development of functional rumen. Digestion kinetics in reticulo- rumen. Role of rumen microbes, Classification of rumen microbes Significance of rumen fungi- Defaunation and transfaunation. Microbial fermentation in rumen. VFA production, inter- conversion and utilization. Dietary protein breakdown. Microbial protein synthesis. NPN compounds and their utilization. Recycling of urea in ruminant, Ammonia toxicity - Role of slow release urea compounds. Manipulation of rumen fermentation. Bio-hydrogenation and utilization of dietary lipids. Methanogenesis their mechanism of production, essentiality and methane inhibitors. Carbon trading."]
      },
      {
        "num": 4,
        "title": "Non-ruminant Nutrition",
        "paragraphs": ["Comparative gastrointestinal physiology of monogastrics – digestion and metabolism of organic nutrients in poultry and swine. Significance of minerals and vitamins in mono-gastrics. Inter relationship in nutrient sparing activity. Feeding systems. Role of feed additives - Factors affecting nutritional quality and performance. Special nutritional needs of rabbits, horses and companion animals."]
      },
      {
        "num": 5,
        "title": "Nutrient Requirements",
        "paragraphs": ["Energy protein requirements for maintenance and productivity in ruminants and non-ruminants. Colostrum feeding of calf, mineral and vitamin requirements. Nutrient intake in relation to productivity. DM: water intake ratio. Palatability. Nutritional intake and energy density. Feeding standards - NRC, ARC, Kearl and Indian etc. Nutrient requirements under temperate and tropical environment. Feeding strategies during different stress conditions and natural calamities - Ration formulation - least cost rations, ration formulation application."]
      },
      {
        "num": 6,
        "title": "Forage Conservation and Evaluation",
        "paragraphs": ["Natural and cultivated forges-Their composition and nutritive values. Nutritive value Index. Forage quality evaluation in range animals -Role of indicator methods-Advances in silage and haymaking- Factors affecting quality of conserved forages- Quality criteria and grading of silage and hay under tropics-artificial drying of forages."]
      },
      {
        "num": 7,
        "title": "Global feed industry and production scenario",
        "paragraphs": ["Feed Processing and Technology Methods of feed processing - physical, chemical and biological effect of processing on nutritional quality and utilization. Pelleted and extruded feeds. Quality control of raw feedstuffs and finished feeds: Significance of BIS (standards). Handling and storage of raw and finished feeds. Methods to improve shelf life of fat rich feeds, Byproducts of newly introduced commercial crops including residues of genetically modified feeds, Newer and alternative feed resources, Alternative feed resources. Current approaches in enriching tropical feed resources - concept of total mixed ration and advances in complete diet formulation."]
      },
      {
        "num": 8,
        "title": "Anti-metabolites and Toxic Principles",
        "paragraphs": ["Naturally occurring anti-nutritionalfactors and common toxins in feeds and forages. Methods of detoxification. Health hazards due to residual pesticides in feeds and forages - Environmental pollutants."]
      },
      {
        "num": 9,
        "title": "Elements of Research Methodology",
        "paragraphs": ["Principles of animal experimentation -Experimental designs in nutritional research. Modern methods of feed evaluation – Invitro, gas production and nylon bag techniques, Rumen simulation techniques -Rusitec Tracer techniques in nutrition research - Role of NIR Spectroscopy - Feed microscopy in quality evaluation of feedstuffs."]
      },
      {
        "num": 10,
        "title": "Clinical Nutrition",
        "paragraphs": ["Role of nutrition to control digestive and metabolic disorders (milk fever, ketosis, ruminal acidosis-laminitis, bloat), metabolic profile tests. Role of nutrition in immunity, nutrition and reproduction, nutrients as antioxidants. Role of nutrition in management of GI parasites"]
      }
    ]
  },
  {
    "code": "19",
    "title": "LIVESTOCK PRODUCTION & MANAGEMENT",
    "units": [
      {
        "num": 1,
        "title": "General",
        "paragraphs": ["Present status and future prospects of livestock and poultry development in India. Animal production systems in different agro-climatic zones of the country. Sustainability issue in relation to environment. Livestock farming systems. Effect of mechanization of agriculture on livestock sector. Breeds of cattle, buffalo, sheep, goat, pigs, equine, camels, rabbits and poultry. Various livestock and poultry development programmes & their impact on productivity & health. Livestock behaviour vis-a-vis adaptation and production. Behaviour & welfare. Systems of behaviour. Sexual behaviour in various species of livestock and poultry. Social order in farm animals. Behavioural aberrations — causes and control. Adaptation of livestock and poultry in tropics, deserts cold and high altitudes. Biosecurity and environmental considerations. Emerging challenges for livestock production in relation to the climate change scenario. Biotechnology in animal improvement."]
      },
      {
        "num": 2,
        "title": "Breeding Management",
        "paragraphs": ["Basic principles of inheritance. Concept of heritability, repeatability and selection. Important methods of selection and systems of breeding in farm animals and birds. Importance of maintaining breeding records and their scientific interpretation."]
      },
      {
        "num": 3,
        "title": "Feeding Management",
        "paragraphs": ["Nutrients and their functions. Nutritional requirements and feeding managements of different categories of livestock and poultry. Feed additives including antibiotic and probiotic feeding in farm animals and birds. Formulation and compounding of rations for various categories of livestock and poultry. Least cost ration formulation. Systems of feeding livestock and birds. Feeding standards for livestock and poultry. Feed conversion efficiency of various categories of livestock and poultry. Processing and storage of conventional and nonconventional feed ingredients. Agro-industrial by-products in animal feeds."]
      },
      {
        "num": 4,
        "title": "Reproduction Management",
        "paragraphs": ["Reproductive systems of farm animals and birds. Climate and nutrition affecting reproductive performance in farm animals. Importance of early pregnancy diagnosis. Methods of heat detection. Artificial insemination. Oestrous prediction and synchronization. Causes of disturbed fertility and its prevention in farm animals. Management factors affecting reproductive efficiency. Summer and winter management problems and their solutions."]
      },
      {
        "num": 5,
        "title": "Shelter Management",
        "paragraphs": ["Housing systems, Selection of site and lay out of animal and poultry houses. Space requirement for livestock and poultry, Housing designs in different agro-climatic regions. Macro and micro- climatic changes affecting designs of animal and poultry houses. BIS (standards) for livestock and poultry housing. Construction of cheap animal and poultry housing utilizing local resources. Automation in livestock farming. Types & designs of Milking parlours suitable for different scales of production. Disposal of animal wastes under urban and rural conditions. Disposal of carcasses."]
      },
      {
        "num": 6,
        "title": "Health Management",
        "paragraphs": ["General approach to livestock health programmes. Prevention of diseases. Hygiene and sanitation on animal farm. Symptoms of ill health, important infectious diseases of livestock and poultry and their control. Vaccination schedules in animals and poultry. Internal and external parasites and their control. Accidental health disorders and their control. Common disinfectants used on animal farms. Concept of first aid at farms. Segregation and quarantine management for large animals and birds. Quarantine Act, Zoonotic diseases, labour health programme."]
      },
      {
        "num": 7,
        "title": "Production and Management of Cattle and Buffalo",
        "paragraphs": ["Cattle and buffalo production trends and factors affecting them. Prenatal and postnatal care and management of cattle and buffalo. Care of neonates and young calves. Management strategies for reducing mortality in calves, age at first calving, and calving intervals. Management to improve reproductive efficiency in cattle and buffalo. Management strategies against summer & winter stress. Feed conversion efficiency for growth and milk production. Application of body condition scoring & other scoring techniques to improve productivity & efficiency of dairy animals. Milking management: hand vs machine milking practices. Standard milking protocols for clean milk production. Management practices for high yielding cows & buffaloes. Standard norms for manpower deployment for dairy farms & measures for improving labour efficiency. Dairy farm management efficiency measures. Mechanization & automation of various dairy farm operations (milking, feeding, waste disposal, heat detection, identification & health monitoring)."]
      },
      {
        "num": 8,
        "title": "Production and Management of Other Animals",
        "paragraphs": ["Draft animals: Population dynamics of various categories of draft and work animalsin India. Characteristics of draft animals. Estimating draft capacity of different species. Harness for various types of draft animals. Training of work animals. Feeding, care and management of draft animals. Management of camel with special reference to rearing, feeding and watering. Behavioural studies of various draft animals. Economics of draft animals vis-à-vis machine power. Sheep and goat: Selection of breeds and breeding systems for improving wool,mohair, meat and milk. Feeding practices for economic rearing. Scope of intensive milk and meat production from goat. Mutton and wool production from sheep. Low cost shelter management. Sheep and goat reproduction. Health management. Poultry: Brooding of chicks. Management of growing, laying and breeding flocks.Shelter management. Cage layer management and well-being of birds. Light management. Hatchery business management. Management during stress. Chick sexing. Maintenance of farm records. Health and sanitation problems. Prevention and disease control. Poultry shows. Handling care of table eggs and processing of birds for meat. Automation in livestock farming. Types & designs of Milking parlours suitable for different scales of production. Disposal of animal wastes under urban and rural conditions. Disposal of carcasses."]
      },
      {
        "num": 9,
        "title": "Wildlife Management",
        "paragraphs": ["Status of wildlife in India and its conservation. Biological and ecological basis of management of wildlife. Breeding and feeding of wildlife in captivity. Principles & practices health management of wild animals."]
      },
      {
        "num": 10,
        "title": "Forage Production and Conservation",
        "paragraphs": ["Classification of feeds and forages. Feed and fodder resources used for feeding of livestock and poultry. Nutritive value of feeds and fodders. Conservation and preservation of feeds and fodders. Annual and perennial fodder crops. Strategies for round the year fodder production. Pasture development and management. Enrichment of poor quality roughages."]
      },
      {
        "num": 11,
        "title": "Economics and Marketing of Livestock and Poultry and their Products",
        "paragraphs": ["Economic principles as applied to livestock production. Production functions. Farm size, resources and product combinations. Cost concepts. Criteria for use of resources in livestock production. Maintenance of evaluation of different production records. Insurance and financing of livestock enterprises. Project formulation for setting up livestock farms. Different approaches to marketing of livestock and its products. Present status of cattle fairs and methods of selling livestock. Market news and information. Estimation of cost of different livestock products (milk, meat, egg & wool). Determination of prices of livestock products."]
      }
    ]
  },
  {
    "code": "20",
    "title": "LIVESTOCK PRODUCTS TECHNOLOGY",
    "units": [
      {
        "num": 1,
        "title": "Basic and General Aspects of Livestock Products",
        "paragraphs": ["Composition and physico-chemical properties of cow and buffalo milk. Milk proteins, lipids, carbohydrates, minerals, vitamins and other minor constituents of milk. Nutritive value of milk. Reception of milk - platform tests, filtration and clarification, Membrane processing and related techniques, chilling, separation, standardization, pasteurization and homogenization. Cleaning and sanitation of dairy equipments. Present status and future prospects of meat and poultry industry. Structure, composition, physical biochemical and nutritive aspects, and functional properties of different kinds of meat, fish, poultry and eggs. Sensory evaluation and organoleptic properties of livestock products. Post-mortem aspects of muscle as meat. Ageing of meat and chemical changes. Meat in human health. Bacteria, yeasts, molds, parasites important in food microbiology. General principles of spoilage. Chemical and deteriorative changes caused by micro-organisms. Contamination and spoilage of meat, fish, poultry and eggs. Food poisoning and food-borne infections. Assessment of microbial condition and wholesomeness of different livestock products. National and International microbial standards."]
      },
      {
        "num": 2,
        "title": "Abattoir and Poultry Processing Plants",
        "paragraphs": ["Origin and source of animal foods. Lay out, construction, design, organization, operation and maintenance of abattoirs and poultry processing plants. Pre-slaughter care and slaughtering techniques for different food animals and birds. Effect of transport on meat Quality. Ante- mortem and post-mortem inspection. Judging and grading of animals and birds on foot and on rail. Carcass grading and preparation of cut up parts. Condemnation and disposal of unfit material. Disposal of slaughterhouse effluents. Sanitation, plant operation and maintenance. Sanitary standards for meat packing plants. Meat cutting and deboning. Adulteration and misrepresentation of meat. State, municipal and other regulations pertaining to meat trade. Meat food products order. Processing and utilization of various animal and poultry by-products, slaughterhouse and poultry plant offals. Methods of utilization of blood, fat, hides and skin, horns, hooves, wool, hair, feather, glands and other byproducts. Importance and utilization of by- products in industry, Application of computer science in abattoir operation. Robot technology and its application in meat and poultry industry."]
      },
      {
        "num": 3,
        "title": "PFA and FSSAI standards of different dairy products",
        "paragraphs": ["Processing and Preservation Principles of processing of dairy products. Special milk: sterilized milk, flavoured milk, homogenized milk, soft curd milk, Vitaminized/irradiated milk, fermented milk, standardized milk, reconstituted/rehydrated milk, recombined milk, toned, double toned milk, skimmed milk, Humanized milk. Processing of dairy products: - butter, butter oil, ice- cream, fresh and ripened cheeses, cream, condensed milk, dried milk, dried milk products etc. Indigenous dairy products: ghee, khoa, dahi, misti dahi, makkhan, chhana, paneer, Khurchan, Lassi, kunda, milk cake, Organic milk. Principles of preservation of livestock products. Equipment and technology of processing and preservation. Industrial food preservation, chilling, freezing, freeze drying, dehydration, bio preservation, canning irradiation, pasteurization, curing, smoking, use of chemical additives and antibiotics. Recent advances in preservation of livestock products. Cooking methods including micro-wave cooking. Tenderisation and use of enzymes for processed foods. Production of value added products, process methods, process optimization and quality control. Development and preservation self-stable (canned and dehydrated) intermediate moisture, textured, cured, fermented fabricated meat and poultry products. Sanitation, regulation and inspection of processed meat foods. Development of emulsified, communited, restructured and other processed meat products. Desugarization, freezing, pasteurization and dehydration of eggs. Principles involved in preparation of egg powder and other egg products. Effect of processing on nutritional, chemical, microbiological and organoleptic qualities of livestock products. Economics of pre-costing and product development. Application of biotechnology in processing and preservation of meat, poultry and fish products. Genetically modified foods. Bioactive products and biogenic amines."]
      },
      {
        "num": 4,
        "title": "Wool, Mohair and Fur",
        "paragraphs": ["Basic aspects of wool science. Development and structure of wool fibers. Shearing, physical and chemical characteristics, processing, grading, standardization, storage and marketing of wool, mohair, fur and other speciality fibers (National and International)."]
      },
      {
        "num": 5,
        "title": "Packaging",
        "paragraphs": ["Principles of packaging. Types of packaging materials. Characterization, methods and systems of packaging. Gas packing, Vacuum packing, modified atmosphere packing, controlled atmospheric packaging, shrink and stretch packing, industrial packaging. Aseptic and retort pouches. Standardization and quality control of packaging material. Product attributes and packaging requirements for different livestock products. Latest trends in packaging of meat, poultry, eggs, wool and fish products: Active and smart packaging, antimicrobial packaging, edible films and coatings, nanocomposite materials for food packaging. Use of biosensors in livestock products packaging."]
      },
      {
        "num": 6,
        "title": "Quality Control",
        "paragraphs": ["Grades and grading of livestock products. Stress factors effecting meat quality – PSE, DFD, Hot boning, Cold shortening, thaw rigor, freezer burn and electrical stimulation. Regulatory and inspection methods – Municipal and State laws. Bureau of Indian Standards and International Standards of fresh meat and poultry including their products and by-products. Detection of antibiotics, chemical residues, heavy metals and toxins in meat. Techniques for detection of adulteration of meat. Different techniques for meat speciation. HACCP concept of quality control of meat, fish, poultry and eggs."]
      },
      {
        "num": 7,
        "title": "Marketing",
        "paragraphs": ["Livestock production and supply characteristics. Meat consumption and related demands. Present status, constraints and future aspect of livestock production and marketing. Types of market and trends in marketing livestock products and by-products, wholesale, retail and future trends. Consumer aptitude, education and awareness, and popularization of new products. Corporate bodies in regulation of markets, marketing boards, Co-operative agencies, internal trade and development of international market for livestock products. Organization, operation and sanitation of meat, poultry, fish and egg retailing units. Fast food chains and super markets. Situation and outlook and methods for promotion and marketing of livestock products."]
      }
    ]
  },
  {
    "code": "21",
    "title": "POULTRY SCIENCE",
    "units": [
      {
        "num": 1,
        "title": "Poultry Genetics and Breeding",
        "paragraphs": ["Phylogeny of poultry species, class, breed, variety and strains of chickens, ducks, geese, turkeys and other species of poultry. Mendelian traits in poultry. Inheritance of qualitative traits in poultry and their usefulness. Inheritance of comb, plumage and other qualitative traits. Sex- linked and sex influenced traits, their inheritance and usefulness. Economically important traits and their modes of inheritance. Gene action influencing the traits. Lethal and semi-lethal traits in poultry and their mode of inheritance. Quantitative traits. Inheritance of egg number, egg weight, growth rate, livability, fertility, hatchability, egg quality and other economic traits. Heritability and their estimates. Genetic correlations, their computation and application. Selection methods for genetic improvementnatural, artificial, directional, disruptive and stabilizing. Individual selection and family selection. Mass selection, combined selection and indirect selection. Construction of selection indices. Exploitation of additive and nonadditive gene effects. Selection for specific characters. Recurrent and reciprocal recurrent selection. Part record versus complete record selection. Genotype and environment interaction. Relative merits and demerits of different methods of selection. Different mating systems-Diallel mating, pair mating, pen mating and block mating. Artificial insemination – collection and insemination techniques, dilution, diluents and cryopreservation of semen. Inbreeding and out-breeding. Pure-line breeding. Cross-breeding. Hybridization and hybrid vigour in improving economic traits, 3-way and 4-way crossing and development of hybrids. Modern trends in commercial poultry breeding. Major genes and their usefulness in poultry breeding in tropics. Dwarf gene and its usefulness in broiler breeding. Practical breeding programmes for developing broilers and layers. Selection for disease resistance. Immunogenetics. Blood group systems. Biochemical polymorphism and usefulness in poultry breeding. Development of transgenic chicken. Different molecular techniques for estimation of genetic diversity and similarity among breeds and lines of poultry. Scope of integrating quantitative and molecular approaches for genetic selection in poultry."]
      },
      {
        "num": 2,
        "title": "Poultry Nutrition",
        "paragraphs": ["Various nutrients and their role in poultry. Nutrient requirements of different species of poultry as per Bureau of Indian Standards and National Research Council of the USA. Partition of energy. Estimation of M.E. and T.M.E. Essential and critical amino acids and their inter- relationships. Evaluation of protein quality. Essential fatty acids. Essential vitamins and minerals and their functions. Nutrients deficiency, toxicity, synergism and antagonism. Naturally occurring toxicants, their adverse effects on poultry and methods to overcome them. Fungal exotoxins of feed origin, their adverse effects on poultry, and methods to overcome them. Different systems of feeding wet mash, dry mash, crumble and pellet feeding. Restricted and phase feeding programme. Male separate feeding. Factors influencing the feed intake. Feed ingredients and sources of various nutrients. Quality control and BIS specifications for feed ingredients. Unconventional feed stuffs and their utilization for economic feed formulation. Feed formulation for different species and groups. Least cost feed formulation and linear programming. Non – nutrient feed additives. Antibiotics, probiotics – direct feed microbials,"]
      },
      {
        "num": 3,
        "title": "Avian Physiology",
        "paragraphs": ["Homeostasis and its regulation; Characteristics features of endocrine glands; Regulation of feed and water intake; Feed Passage rate in G.I. tract in relation to digestion and absorption efficiency; Functional regulation of digestion, absorption and metabolism of nutrients; Endocrine control and variable factors influencing growth process; Mechanisms that determines the sex and allows the development of left ovary and oviduct only; Physiological control of age at sexual maturity, ovarian follicular hierarchy, atresia, ovulation, oviposition, pause, clutch size and secretion of egg components; Photoperiodism and its role in optimization of reproductive functions; physiology of avian testes, spermatogenesis, semen ejaculation and its characteristics. Fate of sperm in oviduct and fertilization; Respiratory system – mechanisms of gaseous exchange; Thermoregulatory and stress mechanisms; Physiobiochemical stress responses and remedial approaches; Factors influencing reproductive functioning."]
      },
      {
        "num": 4,
        "title": "Poultry Products Technology",
        "paragraphs": ["Structure, chemical composition and nutritive value of egg. Various measures of egg quality. Shell, albumen and yolk quality assessment. Factors influencing egg quality traits. Mechanism of deterioration of egg quality. Weight and quality grades of egg as per BIS, Agmark and USDA standards. Egg processing and storage. Different methods of preservation of table eggs and their relative merits and demerits. Preparation of various egg products and their uses. Processing, packing, preservation and grading of poultry meat. Further processing and fast food preparation. Physical, chemicals, microbial and organoleptic evaluation of meat quality. Processing and utilization of egg and poultry processing waste."]
      },
      {
        "num": 5,
        "title": "Poultry Management",
        "paragraphs": ["Poultry industry in India – past, present and future prospects. Statistics of egg and meat production in India. Major constraints facing the poultry industry. Selection, care and storage of hatching eggs. Principles and methods of incubation. Concept of modern hatcheries. Factors essential for incubation of eggs. Testing of eggs. High altitudes and hatchability of eggs. Embryonic communication. Photo acceleration and embryonic growth. Factors influencing hatchability and production of quality chicks. Analyzing hatchability problems. Hatchery hygiene. Fumigation procedure. Prevention of hatchery borne diseases. Utilization and disposal of hatchery waste. Prerequisite of good hatchery. Lay out of a modern hatchery. Equipments required in a modern hatchery. Single and multi-stage incubators. Hatchery business. Sexing, handling, packaging and transportation of chicks. Principles and methods of brooding. Space required for brooding, rearing, feeding and watering. Preparation of brooder house to receive young chicks. Forced feeding of turkey poults. Brooding of quails, ducklings and turkey poults. Managements during growing period. Overcrowding, culling. Management of replacement pullets for egg production and breeding stocks. Management of layers and breeders. Light management. Debeaking, dubbing and other farm routines. Littre management. Broodiness and forced moulting in layers. Management of turkey, ducks, quails and Guinea fowl. Summer and winter management. Farm location and site selection. Ideal layout of poultry houses for different systems of rearing. Design of poultry houses like brooder, grower, broiler, layer and cage house, poultry processing unit, feed mill, etc. Environmentally controlled and open poultry houses. Types of construction materials used. Cross-ventilation and ridge ventilation. Effect of pollution on production performance of birds. Ammonia control in poultry houses. Type of brooders, feeders, waters, laying nests, cages, etc. Automation in poultry production."]
      },
      {
        "num": 6,
        "title": "Economics and Marketing",
        "paragraphs": ["Economic principles as applied to poultry production. Production functions. Farm size-resources and product combinations, efficiency criteria in use of resources in poultry production. Cost concept. Maintenance and evaluation of different production records. Insurance and financing of poultry enterprises. Project formulation for setting up of poultry farms and hatcheries. Production and requirement of poultry products in India and for exports. Various marketing channels. Transportation of eggs and chicken. Marketing approaches. Horizontal and vertical integration in poultry industry and their importance. Price spread in marketing of poultry and poultry products. Role of cooperatives in poultry farming."]
      },
      {
        "num": 7,
        "title": "Poultry Health Management",
        "paragraphs": ["Common diseases of poultry – bacterial, viral, fungal, protozoan, parasitic and other emerging diseases of poultry, their prevention, control and treatment. Metabolic and nutrient deficiency diseases and disorders. Vaccination programmes. Deworming programmes. Control of coccidiosis, worms, ectoparasites and flies. Medication procedures. Cleaning and disinfection of poultry houses. Drinking water sanitation. General farm sanitation and hygiene. Safe disposal of dead birds and farm waste. Stress control. Heat stroke. Cold shock. Vices of poultry and their control. Bio-security measures in poultry farms."]
      }
    ]
  },
  {
    "code": "22",
    "title": "VETERINARY PARASITOLOGY",
    "units": [
      {
        "num": 1,
        "title": "Veterinary Helminthology",
        "paragraphs": ["Introduction to veterinary helminthology, general account of morphology, classification, life- cycle patterns, epizootiology, pathogenesis, symptoms, diagnosis; treatment and control of parasites belonging to the various families, Identification of various snail species, laboratory rearing, dissection and general control measures against snail borne helminthosis. Vaccines and recent advances in diagnostic techniques for helminth diseases."]
      },
      {
        "num": 2,
        "title": "Veterinary Entomology",
        "paragraphs": ["Introduction to veterinary entomology, classification, distributions, morphology, life-cycle, seasonal patterns and economic significance of insects and acarines belonging to the various families. Treatment, control and integrated arthropod pest management. Current advances in immunological interventions/ Control of arthropods, Vaccines and recent advances in diagnostic techniques for arthropods"]
      },
      {
        "num": 3,
        "title": "Veterinary Protozoology",
        "paragraphs": ["Introduction to veterinary protozoology, classification, morphology, life-cycle, clinical symptoms, pathogenesis, diagnosis, chemotherapy, prophylaxis and control of parasites belonging to the various families, Vaccines and recent advances in diagnostic techniques for protozoan diseases."]
      },
      {
        "num": 4,
        "title": "Clinical Parasitology",
        "paragraphs": ["Clinical and parasitological signs of parasitic infections in domestic animals, Parasitic diseases of skin, eyes, alimentary, respiratory, urinary, genital, nervous, cardio-vascular and haematopoietic systems. Keys to identification and different diagnosis of helminthic eggs, nematode larvae, gravid proglottids of major tape worms, blood protozoans and apicomplexan group of parasites."]
      },
      {
        "num": 5,
        "title": "Parasitic Zoonoses",
        "paragraphs": ["Introduction and importance of parasitic zoonoses, classification of parasitic zoonoses, geo- veterinary and epidemiological aspects including factors influencing prevalence, distribution and transmission of diseases. Role of reservoir hosts, natural habitat, wildlife and their public health significance, clinical features, pathology, diagnosis, treatment, control and prophylaxis of zoonotic parasitic infections."]
      },
      {
        "num": 6,
        "title": "Management of Livestock Parasitism",
        "paragraphs": ["Factors affecting epidemiology, host environment, development and survival of infective stages, microhabitat, seasonal development (hypobiosis/diapause), dietary and host factors altering susceptibility, concurrent infections. Influence of genetic factors, general approaches to control of parasitic diseases – stock management practises, stock rates, rotational grazing, clean grazing. Parasite worm burden (EPG). Strategic and tactical control strategies involved in chemical control of helminth, protozoan and arthropod infestations. Broad and narrowspectrum anthelmintics, antiprotozoal drugs, insecticides and acaricides. Newer drug delivery systems- slow and pulse release methods. Anthelmintic failure – drug resistance monitoring and management. Prospects of alternative methods of control, breeding for host resistance against parasites. Control of vectors and intermediate hosts and sustainable management. Estimation of economical losses due to parasitic diseases."]
      },
      {
        "num": 7,
        "title": "Immunoparasitology",
        "paragraphs": ["General principles of parasitic immunity and immune responses to helminths, protozoa, arthropods – The adaptive immune responses, evasion of immunity, classical antiparasite responses – concomitant immunity, premunition, spring-rise, self-cure, VLM, CLM, parasitic granuloma, nodule formation, Hypersensitivity reactions to parasitic diseases. Parasitic antigens relevant to immunity and diagnosis, their identification and purification-general protocols, immunomodulators and their use in immunopotentiation. Demonstration and characterisation. Development of live, attenuated, killed and new generation vaccines."]
      },
      {
        "num": 8,
        "title": "Diagnostic Parasitology",
        "paragraphs": ["Laboratory diagnostic procedures for parasite identification and detection, coprodetection techniques, floatation/concentration, methods, direct microscopy, parasitic staining and special techniques used in parasite identification. Culture and identification of nematode larvae, cercaria, identification of metacestodes and animal infestation, methods for parasite isolation. Diagnostic procedures for manage and bot infestations. General immunodiagnostic assays (ELISA, IFAT, Dot-ELISA, EITB). Principles of validation of diagnostic assays, and OIE recommendations for diagnosis and knowledge of referral laboratory of O.I.E. and molecular techniques used in parasite epidemiology and diagnosis."]
      }
    ]
  },
  {
    "code": "23",
    "title": "VETERINARY PUBLIC HEALTH & EPIDEMIOLOGY",
    "units": [
      {
        "num": 1,
        "title": "Veterinary Public Health",
        "paragraphs": ["Definitions, concept of Public Health, Intersectoral approach to Human Health, Veterinary Medicine, Veterinary Public Health, Human health goals, veterinarians participation in public health and justifications, Veterinary Public Health Unit — its dimensions and functions, National and International organizations related with Public and Veterinary Public Health, Rural health, Role of Public Health Veterinarians in Public Health, Health Delivery System."]
      },
      {
        "num": 2,
        "title": "Milk Hygiene",
        "paragraphs": ["Definitions, Dairy Industry and milk hygiene in India and other countries, Microbiology, of milk and milk products, microbial spoilage of milk and its products, Bacteriophage, Contamination of milk and its products, Public health aspects of residues: agricultural chemicals, antibiotics and drugs, toxic metals, plant toxins, mycotoxins and adulterants, Milk borne diseases, Milk hygiene, Hygienic aspects of production of milk and processing and manufacture of milk products, Clean milk production, Prevention of contamination by sanitation at dairy farm, collection centers, milk processing and manufacturing plants. Pasteurization, Sterilization, Standards. Quality control tests applied to milk and milk products."]
      },
      {
        "num": 3,
        "title": "Meat Hygiene",
        "paragraphs": ["Definitions, Meat industry and meat hygiene in India and other countries. Raising meat food animals and birds, their trade and transport. Hygienic aspects of slaughter, bleeding, dressing and processing and manufacture of carcass meat and meat products. Rigor mortis, Emergency and causality slaughter. Abattoir/ Meat plant Sanitation, Microbiology of meat and their products. Sources of contamination, Disposal and reclamation of slaughterhouse wastes and by-products and associated public health problems. Spoilage of meat and meat products, Preservation of meat. Meat food safety, Ante mortem and post mortem examination, Inspection of poultry meat, eggs, fish and meat from game animals, Judgment, Indices of sanitary quality, National and International standards, Bacteriological, serological and biochemical tests for quality control, substitution and adulteration."]
      },
      {
        "num": 4,
        "title": "Food-borne Infections and Intoxications",
        "paragraphs": ["Definitions, Classifications of Food borne diseases, Meat-borne diseases, Milk-borne diseases, Infections and intoxications traced to consumption of fish/eggs, Fast/Street/Convenience foods, Epidemiological characteristics of food-borne infections and intoxications, Sources of pathogens and factors favouring for poisoning, bacterial, viral, protozoan, helminthic, mycotic and chemical food poisoning, Epidemiological investigation of food-borne infections and intoxications, Food specific attack rate. Odd ratio, Detection of foodborne pathogens and their toxins. Management of food poisoning."]
      },
      {
        "num": 5,
        "title": "Zoonoses",
        "paragraphs": ["Definitions, Concept and classification of Zoonoses, Ecological aspects of Zoonoses, Wild animals-, cold blooded animals - domestic animals -, and aquatic life, -associated Zoonoses, Vectors-, milk-, meat-, egg-, fish- and waterspread Zoonoses, Occupational zoonoses, Nosocomial zoonoses, xenozoonoses, Nationally and internationally emerging and re-emerging Zoonoses, Epidemiology of bacterial, rickettsial, viral, parasitic and mycotic Zoonoses, Principles of Zoonoses management: methods of prevention, control and eradication of Zoonoses."]
      },
      {
        "num": 6,
        "title": "Environmental Hygiene",
        "paragraphs": ["Natural sources of water, water hygiene, Pure and wholesome water; microbial contamination and chemical pollution of water, Impurities in water, plankton, Purification and sanitization of water, Waterborne diseases, Microbiological examination of water, Potable water, Standards for drinking water. The atmosphere. Air Pollutants, Air-borne pathogens and diseases, Ventilation, Methods of air purification. Agricultural chemicals, industrial wastes, domestic and farm effluents polluting environment – and associated hazards and preventive measures. Antibiotic and pesticide residues and their effect on health. Waste-recycling, Methods of disposal of dead animals. Rodents and Vector control measures."]
      },
      {
        "num": 7,
        "title": "Epidemiology",
        "paragraphs": ["Definitions, Epidemiology, Epizootiology, Causal association, concept of infection, Theory of natural nidality, Ecological basis of diseases, Disease transmission, Epidemic process, Distribution of diseases in space and time, Epidemiological hypothesis, Types of epidemiological studies, Epidemiological survey, surveillance, monitoring of diseases, experimental epidemiology, epidemiological measurements, Predictive epidemiology, Epidemiological models, Sero-epidemiology. Use of information technology and computer applications in disease monitoring, Epidemiological investigation and evaluation of intervention measures. Scope of Epidemiology: Definitions, uses, components, subdisciplines and types of epidemiology, Concept of causality and epidemiological hypothesis, Measures of describing disease occurrence and frequency in animal populations, epidemiological rates and ratios, Determinants of disease, epidemiological triad, Transmission and maintenance of infection, ecology of disease and landscape epidemiology, Patterns of disease, Survey of animal disease , surveillance and monitoring, Data collection, management ,storage, retrieval and presentation, Epidemiological studies: observational and experimental, Serological epidemiology, Economics of animal disease, Control and eradication of disease, Use of information technology and computer applications in disease monitoring, Epidemiological investigation and evaluation of intervention measures."]
      },
      {
        "num": 8,
        "title": "Experimental Animal Medicine",
        "paragraphs": ["Occupational health and safety in the care and use of research animals. Breeding, care and management of experimental animals, Production of gnotobiotic, germfree, specific pathogen free, transgenic, syngenic animals and tailor-made animals in relation to public health, provisions of Animal welfare and Society for Prevention of Cruelty to Animals Act."]
      },
      {
        "num": 9,
        "title": "Health Education",
        "paragraphs": ["Health education, communication techniques, Participatory programmes for awareness creation among agricultural workers, butchers, laboratory staff and those engaged in zoological gardens, laboratory animals rearing, processing of animal produce about occupational hazards and hazards to consumers."]
      },
      {
        "num": 10,
        "title": "Standard Guidelines and Legislation",
        "paragraphs": ["Definitions, standards/guidelines of products and product ingredients. Hazards Analysis Critical Control Points (HACCP), Good Manufacturing Practices (GMP), Good Laboratory Practices (GLP), Milk and Milk Product Order (MMPO), Meat Food Products Order (MFPO), Total Quality Management (TQM), Quality assurance and food safety management systems, Bureau of Indian Standards, International Organization for Standards, Codex Alimentarius, World Trade Order, Sanitary and Phyto-sanitary (SPS) measures, Technical Barriers to Trade (TBT), National and International Standards related to milk, meat, fish and their products and hygienic standards to ensure safety to domestic and foreign consumers of products of animal origin."]
      },
      {
        "num": 11,
        "title": "Microbiology in Public Health",
        "paragraphs": ["Food microbiology, Characters of food bacteria, moulds, yeast and virus, Classifications of food microbes according to their requirements for growth – temperature, acidity, moisture, oxygen and salt concentration, resistance to microenvironment, Food processing and preservation methods. Pathogen- virulence factors, microbial enzymes, toxic metabolites and other molecules associated with pathogenic mechanisms. Resistance mechanism of survival in environment in and outside the host, Antigens eliciting protective and diagnostic antibodies, Microbiological, Serological, Biological and Nucleotide based diagnostic methods. Issues on bioterrorism."]
      }
    ]
  },
  {
    "code": "24",
    "title": "VETERINARY MICROBIOLOGY",
    "units": [
      {
        "num": 1,
        "title": "General Bacteriology",
        "paragraphs": ["Milestones in the development of microbiology, Classification and nomenclature of bacteria. Structure, function and chemistry of bacterial nuclear apparatus. Cytoplasm, Intracellular granules, Cell wall, Cytoplasmic membrane, Mesosomes, Capsule, Flagella, fimbriae, Endospore, Protoplasts, Spheroplasts, L-forms, Involution forms. Bacterial stains, staining and microscopy. Growth and nutritional requirements of bacteria. Bacterial enzymes. Respiration in bacteria. Carbohydrate protein, fat and nucleic acid metabolism in bacteria. Reproduction and growth phase of bacteria. Effects of chemical and physical agents and antibiotics. Bacterial variations including transduction, transformation and conjugation. Bacterial vaccines and toxins. The role of microbial toxins in the pathogenesis of diseases; Biochemical and biological characteristics of toxins produced by various bacteria. Toxin producing Gram-positive and Gram-negative bacteria. Properties and clinical conditions produced by different bacterial toxins."]
      },
      {
        "num": 2,
        "title": "Systematic Bacteriology",
        "paragraphs": ["Systematic study of bacteria belonging to genera Borrelia, Leptospira, Campylobacter, Pseudomonas, Brucella, Bordetella, Escherichia, Citrobacter, Salmonella, Shigella, Klebsiella, Enterobacter, Proteus, Vibrio, Haemophilus, Staphylococus, Streptococcus, Bacillus, Clostridium, Listeria, Erysipelothrix, Corynebacterium, Nocardia, Rickettsia, Chlamydia, Mycoplasma, Acholeplasma, Spiroplasma, Anaeroplasma and Thermoplasma, Rhodococcus, Mycobacterium, Pasteurella and Neisseria."]
      },
      {
        "num": 3,
        "title": "General Virology",
        "paragraphs": ["Historical development of virology. Evolution, classification and nomenclature of viruses. Biophysical and biochemical characteristics of viruses. Cultivation of viruses and their growth pattern in cell culture, embryonated eggs and experimental animals. Purification and concentration of viruses. Qualitative and quantitative assay of viruses. Viral replication. Virus- host cell relationships. Replication strategies of animal viruses and molecular pathogenesis for selected viral system. Latent, persistent and chronic viral infections. Study of genetic variability of animal viruses through use of monoclonal antibodies, autoimmunity, immunosuppression and viral mutation in persistence infections. General principles of laboratory diagnosis of viral diseases. Epidemiology and pathology of viral infections. Immune mechanism in viral diseases. Interference and interferon. Viral vaccines, point of action of antiviral molecules during the replication cycle of a virus and search for new antiviral compounds, viruses and gene therapy. Chemotherapy of viral infections."]
      },
      {
        "num": 4,
        "title": "Systematic Virology",
        "paragraphs": ["Systematic study of RNA and DNA viruses in livestock and poultry with reference to antigenicity, cultivation, pathogenesis, epidemiology, diagnosis and immunity, RNA viruses: Retroviruses and lymphotropic viruses, Visna and Maedi, Arboviruses, Rotaviruses. Birnaviruses. Picornaviruses. Bunyaviruses. Cornoaviruses. Togaviruses, Paramyxoviruses, Orthomyxoviruses, Rhabdoviruses. Picornaviruses. Bunyaviruses. Arenaviruses. Arterioviruses. Caliciviruses. Filoviruses, DNA viruses: Poxviruses. Hepadnaviruses. Iridoviruses, Adenoviruses, Papovaviruses. Parvoviruses. Circoviruses. Unclassified viruses. Slow viruses - Scrapie, Flavi virus, Borna virus, Herpes virus, Asfar virus."]
      },
      {
        "num": 5,
        "title": "Mycology",
        "paragraphs": ["General characteristics of fungi. Classification and study of pathogenic fungi-Epidermophyton, Microsporum, Trichophyton, Cryptococcus, Aspergillus, Blastomyces, Coccidioides, Histoplasma, Candida, Rhinosporidum, Contaminating fungi, Rhizopus, Mucor and Penicillium. Fungi causing mastitis, abortion and mycotoxicosis, Malseezia furfur."]
      },
      {
        "num": 6,
        "title": "Immunology",
        "paragraphs": ["Historical Perspectives. Host-parasite relationships. Antigens. Types of antigens. Properties and specificity of antigens. Factor determining antigenicity. Haptens and carriers. Heterophile antigens. Adjuvants. Mechanisms of action, classification and their uses. Immunoglobulins – their classes and sub-classes, structure and function. Allotypes. Idiotypes. Genes coding for Igs. Generation of diversity. Monoclonal antibodies. Purification of antibodies. Theories of antibody formation. Lymphoid organs: primary, secondary and circulation of lymphocytes, cells involved in the immune response – B lymphocytes, T lymphocytes, subsets and nature of receptors. Macrophages, Dendritic reticular cells, Langerhan’s cells. Cellular interactions Cell-mediated immune responses. Mechanism of interaction of antigen and antibody. The complement system. Classical and alternate pathways. Serological reactions: agglutination, precipitation, neutralization, CFT, FAT, ELISA, DIE, RIA, etc, Immunological methods as an aid to diagnosis, blotting techniques like Northern, Western blotting, Major, Histocompatibility complex: organization. Nature of antigens and MHC restriction. Hypersensitivity – immediate and delayed types, and mechanism of hypersensitivity. Mechanism of immunity, autoimmunity and immunological tolerance."]
      },
      {
        "num": 7,
        "title": "Molecular Cell Biology (Vaccine & Diagnostic Technology)",
        "paragraphs": ["Role of biotechnology in diagnostics and vaccines, RNA electropherotyping. Probes - preparation of cDNA. Use of DNA probe in animal diseases diagnosis. Monoclonal antibodies. Application on monoclonal antibodies for diagnosis of animal diseases. Preparation of monoclonal antibodies. Nucleic acid hybridization. Modern trends in vaccines. Recombinant DNA vaccines and their probable use in animal diseases. Bioinformatic tools in microbial research, Biosafety, Biosecurity, GMP and GLP. Orthomyxoviruses, Rhabdoviruses. Picornaviruses. Bunyaviruses. Arenaviruses. Arterioviruses. Caliciviruses. Filoviruses, DNA _ viruses: Poxviruses. Hepadnaviruses. _ Iridoviruses, Adenoviruses, Papovaviruses. Parvoviruses. Circoviruses. Unclassified viruses. Slow viruses - Scrapie, Flavi virus, Borna virus, Herpes virus, Asfar virus."]
      }
    ]
  },
  {
    "code": "25",
    "title": "VETERINARY PATHOLOGY",
    "units": [
      {
        "num": 1,
        "title": "Introduction, History and Etiology",
        "paragraphs": ["Introduction, history and scope of pathology. Definitions. Etiology of the disease. Predisposing factors, intrinsic and extrinsic factors responsible for the disease. Physical agents, mechanical injuries. Heat, cold and decreased atmospheric pressure, light (photosensitization) UV light, microwaves, electricity, chemical agents-exogenous chemicals (toxin, poisons, drugs and food substances), endogenous chemicals (metabolites, cytolytic or inhibitory immune complexes, free radicles, oxidants)"]
      },
      {
        "num": 2,
        "title": "Haemodynamics Derangements, Degeneration and Necrosis",
        "paragraphs": ["Disturbances of circulation/haemodynamic derangements hyperaemia, ischaemia, haemorrhage, sludged blood, thrombosis, embolism, infarction, oedema and shock. Disturbances of cell metabolism – protein, carbohydrate and lipid metabolism, pigment metabolism, pathological calcification / ossification. Apoptosis, necrosis, gangrene. Ultrastructural changes in cell organelles in haemodynamic derangements and cell metabolic disturbances."]
      },
      {
        "num": 3,
        "title": "Inflammation and Healing",
        "paragraphs": ["Inflammation – definitions associated with inflammatory phenomenon, etiology of inflammation, cardinal signs, pathogenesis of inflammation, chemical mediators released from injured tissues and inflammatory cells. Cellular reponse in inflammation, structure and functions of cells associated with inflammation. Role of humoral and cell mediated defenses. Various classifications of inflammation. Healing, cellular regeneration capability of different body cells. Role of cells (macrophages, fibroblasts, myofibroblasts, endothelial cells), extracellular matrix components and growth factors in healing."]
      },
      {
        "num": 4,
        "title": "Immunopathology",
        "paragraphs": ["Immunopathology – anibody and cells, immuno-competence of foetus and new-born. Immune mediated tissue injury, hypersensitivity reactions- anaphylaxis, Arthus reaction, cyototoxic antibody reaction, immune complex disease, delayed hypersensitivity to chemicals, immunodeficiency diseases, defective immuno-competence, autoimmune diseases."]
      },
      {
        "num": 5,
        "title": "Genetically Determined Diseases",
        "paragraphs": ["Genetic abnormalities, aberrations of chromosomes, mosaicisi, chimerism, anomalies in sex chromosomes and it autosomal chromosomes. Pathological states determined by one or more genes, lethal genes."]
      },
      {
        "num": 6,
        "title": "Disturbances in Cell Growth and Oncology",
        "paragraphs": ["Disturbance in cell growth – aplasia, hypoplasia, hyperplasia, atrophy, metaplasia, dysplasia. Neoplasms-growth, etiology, classification, morphology, and behaviour of the neoplasms, structure and biology of the tumor cell, tumor immunology, tissue response to tumors, spread of tumors, pathological features of various neoplasms."]
      },
      {
        "num": 7,
        "title": "Post-mortem Diagnosis and Histopathological Techniques",
        "paragraphs": ["Post-mortem examination as a diagnostic tool. Post-mortem techniques for different species including poultry, post-mortem changes, lesions in various organs in different diseases, identification and interpretation of lesions, preparation of necropsy reports. Handling of necropsy in vetero-legal cases, collection, preservation and dispatch of materials for diagnosis. Fixation and processing of tissues for histopathology and histochemistry. Different staining techniques. Histochemistry and histoenzymology as diagnostic tools. Principles of electron microscopy, processing of tissue for scanning and transmission electron microscopy."]
      },
      {
        "num": 8,
        "title": "Clinical Pathology",
        "paragraphs": ["Clinical laboratory examination of various biomaterials from different livestock species, complete blood counts, serum enzymology, bone marrow examination, erythrocytes, leucocytes and platelet disorders and their interpretations. Electrolyte and acid base analysis, altered electrolyte concentrations and their interpretations, fluid accumulation disorders, examination of effusions (chemistry and exfoliative cytology). Complete examination of urine, skin scrapings stools, CSF and milk for pathological constituents and interpretation of results."]
      },
      {
        "num": 9,
        "title": "Systemic Pathology",
        "paragraphs": ["Pathology of cardiovascular, haemopoietic, respiratory, digestive, urinary, genital, nervous and musculoskeletal systems, endocrine glands, organ of special senses i.e, eye, ear, skin, appendages."]
      },
      {
        "num": 10,
        "title": "Pathology of Infectious Diseases",
        "paragraphs": ["Pathology of bacterial, mycotic, viral, mycoplasmal, rickettsial, chlamydial and parasitic diseases. Diseases caused by prions."]
      },
      {
        "num": 11,
        "title": "Avian Pathology",
        "paragraphs": ["Farm placements and building in relation to disease, management and nutrition in relation to disease. Biosecurity in the control of diseases. Stress and its effects. Omphalitis and yolk sac infection, Newcastle disease, infectious bronchitis, infectious laryngotracheitis, viral arthritis, infectious bursal disease, egg drop syndrome, inclusion body hepatitis and hydropericardium syndrome, infectious stunting syndrome, swollen head syndrome, Marek’s disease, avian leucosis/sarcoma complex, salmonellosis, pasteurellosis, mycoplasmosis, chlamydiosis, colibacillosis, spirochaetosis, aspergillosis, thrush, mycotoxicosis, parasitic diseases – nematodes, cestodes and protozoa, nepherosis/nephritis syndrome, multi-etiology syndromes. Immunosuppression and conditions/diseases associated with it. Vaccinations against various diseases, their failures and remedies."]
      },
      {
        "num": 12,
        "title": "Nutritional and Production Pathology",
        "paragraphs": ["Pathology of nutritional deficiency disease – protein, carbohydrate, mineral and vitamins. Concept of production diseases – pathology of milk fever, ketosis, magnesium tetany, rumen indigestion, nutritional haemoglobinuria."]
      },
      {
        "num": 13,
        "title": "Pathology of Toxicosis",
        "paragraphs": ["Clinico-pathological features of toxicosis due to heavy meals, mycotoxins, insecticides, pesticides, toxic plants, chemicals and drugs."]
      },
      {
        "num": 14,
        "title": "Pathology of Diseases of Laboratory and Wild Animals",
        "paragraphs": ["Etiopathology of common diseases of laboratory and wild animals."]
      }
    ]
  },
  {
    "code": "26",
    "title": "VETERINARY MEDICINE",
    "units": [
      {
        "num": 1,
        "title": "General Medicine",
        "paragraphs": ["Epidemiology and its ingredients Definitions of diseases known as – infectious, contagious, sporadic, epizootic, enzootic, panzootic, exotic, zoonotic, etc. Meaning and purpose of segregation, isolation, quarantine, etc., role of occurrence, prevalence, incidence, morbidity rate, mortality rate, case fatality rate, mode of transmission, vectors, spread, economics, etc. in terms of epidemiology of diseases. General systemic states like – bacteremia, septicemia, pyemia, toxemia, hyperthermia, hypoglycemia, allergy, anaphylaxis, shock, dehydration, stress, sudden death, anasarca, anaemia, pica, etc."]
      },
      {
        "num": 2,
        "title": "Diagnosis of Animal Diseases",
        "paragraphs": ["History taking. General clinical examination.Special clinical examination – electrocardiography, paracentesis, rumen fluid examination, haematology, blood biochemistry, urinalysis, ophthalmoscopy, otoscopy, endoscopy, ultrasonography, biopsies, etc."]
      },
      {
        "num": 3,
        "title": "Gastroenterology",
        "paragraphs": ["Specific conditions of organs of gastrointestinal system with special emphasis to – simple/acid/alkaline indigestion, GI ulcers, choke, tympany, colic, impaction, traumatic reticulitis / peritonitis, abomasal displacement, ascites, jaundice, hepatitis, enteritis, gastritis, etc."]
      },
      {
        "num": 4,
        "title": "Diseases of Cardiovascular and Pulmonary System",
        "paragraphs": ["Principles of circulatory failure, Acute heart failure, Congestive heart failure, Perpheral circulatory failure. Myocardial and valvular diseases.Epistaxis.Pulmonary congestion and oedema.Emphysema.Pneumonia.Pleurisy, URI Aspiration pneumonia."]
      },
      {
        "num": 5,
        "title": "Diseases of Urinary, Nervous, Musculoskeletal and Integumentary Systems",
        "paragraphs": ["Nephrosis, Nephritis, Pyelonephritis, Cystitis, Urolithiasis, Uremia, Cerebral anoxia, Encephalitis, Encephalomalacia, Meningitis, Encephalomyelitis, Paralysis, Urticaria, Dermatitis, Photosensitisation, Seborrhoea, Conjunctivitis, Otitis, Kerato-conjunctivitis, Corneal ulcers, Eczema, Impetigo, Alopecia"]
      },
      {
        "num": 6,
        "title": "Production and Deficiency Diseases",
        "paragraphs": ["Metabolic profile test, milk fever, Downer’s cow syndrome, ketosis, hypomagnesaemia, diabetic ketoacidosis, hypomagnesaemia, post-parturient haemoglobinuria, azoturia. Fat cow syndrome, rickets, osteomalacia, osteodystrophiafibrosa. Trace mineral and vitamin deficiency."]
      },
      {
        "num": 7,
        "title": "Common toxicities",
        "paragraphs": ["Sources, pathogenesis, clinical manifestations, post-mortem findings, diagnosis and treatment of conditions occurring in the following classes of poisonings: Metal Corrosives/irritants. Plant poisonings. Water-borne toxicities. Pesticide poisonings. Insect bites and stings. Snake bite. Environmental pollution hazards. Radiation hazards and injuries."]
      },
      {
        "num": 8,
        "title": "Infectious Diseases (Bacterial and Mycoplasmal)",
        "paragraphs": ["Etiology, epidemiology, pathogenesis, clinical manifestations, post-mortem findings, diagnosis, treatment and control of the following diseases of livestock : Mastitis, Strangles. Caseous lymphadenitis in sheep and goats.Clostridial diseases.Ulcerative lymphangitis in horses & cattle.Listeriosis, Leptospirosis, Erysipelas, Collibacillosis, Salmonellosis, Pasteurellosis, Brucellosis, TB, JD, Actinomycosis, Actinobacillosis, Glanders and Mycoplasmal diseases."]
      },
      {
        "num": 9,
        "title": "Infectious Diseases (Viral, Chlamydial, Rickettsial and Fungal)",
        "paragraphs": ["Etiology, epidemiology, pathogenesis, clinical manifestations, postmortem findings, diagnosis, treatment and control of the following diseases of livestock: Hog cholera. African swine fever. Leucosis FMD, RP. PPR. BMC BSE. Bovine viral diarrhoea.Mucosal diseases.Bluetongue.Influenza.Maedi.Pulmonary adenomatosis.Rabies.Encephalomyelitis.Pseudorabies.Louping ill.Caprine arthritis, encephalitis, Scrapie, Visna, Contagious ecthyma.Pox, Papillomatosis, Distemper.Infectious canine hepatitis.Parvo virus enteritis.Feline panleucopenia.Anaplasmosis, Heart water diseases, Contagious opthalmia.,Aspergillosis, Ring worm, Bursattee, Lymphangitis, Babesiosis, Theileriosis, Coccidiosis, Trypanosomosis, Toxoplasmosis."]
      },
      {
        "num": 10,
        "title": "Parasitic Diseases",
        "paragraphs": ["Etiology, epidemiology, pathogenesis, clinical manifestations, post-mortem findings, diagnosis, treatment and control of the following diseases of livestock: Major conditions produced by nematode, cestode and trematode infestations. Major conditions produced by arthropod parasites."]
      },
      {
        "num": 11,
        "title": "Poultry Disease",
        "paragraphs": ["Etiology, epidemiology, pathogenesis, clinical manifestations, post-mortem findings, diagnosis, treatment and control of the following diseases of poultry: Newcastle disease, IBD, ILT, mycoplasmosis, coccidiosis, salmonellosis, necrotic enteritis, malabsorption. leucosis. Marek’ disease, mycotoxicosis, avian encephalomyelitis.hydropericardium syndrome. avian influenza, psittacosis-ornithosis, TB, histomonosis, spirochaetosis, trichomonosis, etc., parasitic diseases of poultry."]
      },
      {
        "num": 12,
        "title": "Veterinary Jurisprudence and Ethics",
        "paragraphs": ["Judicial procedure. Duties of veterinarian particularly as an expert evidence. Vetero-legal aspects of wounds.Vetero-legal aspect of death in general, due to diseases, drowning, near drowning, electrocution, lightening, etc. Post-mortem examination of a vetero-legal, cases. Collection and dispatch of materials for forensic science examination.Common offense against animals.Common frauds in dealing with livestock and livestock products.Animal Insurance.Identification of animal species for vetero-legal purposes.Determination of time since poisonings. Water-borne toxicities. Pesticide poisonings. Insect bites and stings. Snake bite. Environmental pollution hazards. Radiation hazards and injuries."]
      },
      {
        "num": 13,
        "title": "Special Therapeutic Approaches",
        "paragraphs": ["Veterinary fluid therapy with fluid, electrolyte, plasma expanders, packed cell transfusions, etc. Clinical assessment of their requirement and doses.Blood transfusion with blood groups in animals-their therapeutic significance.Blood matching methods.Oxygen therapy."]
      },
      {
        "num": 14,
        "title": "Prevention and Control of Diseases",
        "paragraphs": ["General principles of control of diseases. Role of OIE in disease control. Internationally recongnised control methods of designated diseases. Prevention and control methods for national, area and herd based control programmes of diseases like TB, JD, rabies, brucellosis, HS, anthrax, BQ, mastitis, FMD, bluetongue, etc."]
      },
      {
        "num": 15,
        "title": "Common Diseases of Zoo, Laboratory Animals and Wildlife",
        "paragraphs": ["Clinical signs, diagnosis and treatment of diseases of wildlife and zoo animals: Shock, stress, diseases of cardiovascular system, capture myopathy, metabolic and nutritional diseases, toxicosis by chemicals and plants, tuberculosis, paratuberculosis, pasteurellosis, anthrax, rabies, FMD, RP, Kyasanur forest diseases (KFD), surra, helminthiasis. Clinical symptoms, diagnosis and treatment of diseases of laboratory animals: Tyzzer’s diseases, salmonellosis, pasteurellosis, strepto and staphylococcosis, psedudomoniasis, corynibacteriosis, mycoplasmosis (MRM), herpesvirus infection, pox diseases, coccidiosis, toxoplasmosis, giardiasis, helminthic infection, dermatophytosis, scabies, dermatitis, metabolic and nutritional deficiencies. Management related diseases of mice, rat, guinen pig, hamster and rabbit."]
      }
    ]
  },
  {
    "code": "27",
    "title": "VETERINARY PHARMACOLOGY& TOXICOLOGY",
    "units": [
      {
        "num": 1,
        "title": "General Pharmacology",
        "paragraphs": ["Development and Scope, branches of pharmacology,Terminology, Sources and nature of drugs. Pharmacopoeia and drug compendia.Drug Schedules.Factor modifying drug activity. Concepts of pharmacogenetics, pharmacogenomics Gene based therapy, overview of indigenous medicinal plants its active principles in therapeutic use. Pharmacodynamics: Drug structure activity relationship. Drug receptor interaction.Role of secondary messengers.Drug modulation via different types of channels.Characterisation of agonist, antagonists.Pharamacokinetics:Principles, Drug absorption, distribution, metabolism and excretion. Factors modifying drug kinetics.Kinetic constants. Different models, determination of kinetic parameters and application in rational dosage regimen. Pharmacometrics:Drug discovery and development process. Multidimensional screening methods, bioassays.Determination of median doses – LD50, ED50, therapeutic indices.Types of dose response relationship."]
      },
      {
        "num": 2,
        "title": "Drugs Acting on Central Nervous System",
        "paragraphs": ["Role of neurotransmitters in CNS. Sedatives, Hypnotics, General anaesthetics, Hypotheses and clinical stages of anaesthesia.Pre-and post-anesthetics, Molecular mechanism of action of inhalant and parenteral anesthetics.Anticonvulsants.Tranquilizers.Narcotic and non-narcotic analgesics and antipyretics.Drugs affecting behaviour.Drug dependence and addiction and abuses.CNS stimulants. Muscle relaxants. Local anaesthetics."]
      },
      {
        "num": 3,
        "title": "Drugs Acting on Humoral and Autonomic Nervous Systems",
        "paragraphs": ["Neurohumoral transmission. Adrenergic and antiadrenergic drugs including adrenergic neuron blockers.Cholinergic and anticholinergic drugs.Purinergic and Adenosine receptors.Dopaminergic and antidopaminergic agents.Nitric oxide mediators.Neuromuscular and ganglion stimulants and ganglion blockers."]
      },
      {
        "num": 4,
        "title": "Drugs Acting on Cardio-vascular and Respiratory Systems",
        "paragraphs": ["Drugs acting on heart and blood vessles. Antihypotensive and anti-arrhythmic agents.Blood coagulants and anticoagulants. Heamatinics. Haemorrhagic shock and its treatment. Expectorants, antitussives. Cough sedatives. Bronchodilators. Mucolytic agents. Analeptics."]
      },
      {
        "num": 5,
        "title": "Drugs Acting on Digestive System",
        "paragraphs": ["Stomachics. Antacids. Carminatives and antizymotics. Emetics and antemetics.Cathartics. Antidiarrhoeal agents. Antispasmodics. Pharmacology of rumen and rumenotoric drugs. Drugs acting on hepatobiliary system."]
      },
      {
        "num": 6,
        "title": "Drug acting on Urogenital System",
        "paragraphs": ["General principles of electrolyte therapy. Drugs altering fluid balance. Diuretics and antidiuretics.Drugs acting on uterus (oxytocics and tocolytics).Therapy of infertility and improving conception and synchronization of oestrus."]
      },
      {
        "num": 7,
        "title": "Endocrine Pharmacology",
        "paragraphs": ["Mode of action and synthesis of pituitary hormones. Therapeutics of non-pituitary gonadotropin, adrenocorticoids, sex hormones, insulin, thyroid hormones, antithyroid agents, calcitonin, parathormone."]
      },
      {
        "num": 8,
        "title": "Autacoids",
        "paragraphs": ["Pharmacological effects and therapeutics of histamine, antihistaminic agents, 5-HT its antagonists, prostaglandins and leukotrienes, peptides and kinins, rennin and angiotensins. Platelet activators.Anti-inflammatory drugs."]
      },
      {
        "num": 9,
        "title": "Chemotherapy",
        "paragraphs": ["General principles. Classification of antibiotics based on chemistry, mechanism of action, etc., Drug allergy, hypersensitivity, mechanism of resistance development. Veterinary drug residues and its impacts.Extra label usage of antibiotics.Withdrawal period for antibiotics.Antiseptics and Disinfectants. Antibiotics: beta lactams (Penicillin, cephalosporins, etc.) protein synthesis inhibitors (aminoglycosides, tetracyclines, chloramphenicol and macrolide/lincosamides, Quinolones, nitrofurans, polypeptide and other miscellaneous and emerging antibiotics. Sulphonamides, thrimethoprim and derivatives.Antifungal, antitubercular, antiviral and antineoplastic drugs.Anthelminitic: Antinematodal, anticestodal, antitrematodal drugs. Antiprotozoans, Anticoccidials. Drugs used for ectoparasite control."]
      },
      {
        "num": 10,
        "title": "Toxicology",
        "paragraphs": ["Terminology. Classification of poisons.Toxicity rating.Principles of selective toxicity.Toxicodynamics.Toxicokinetics.Diagnosis and treatment of poisoning (anti-dotal and non-antidotal).Mechanism of detoxification.Poisons causing respiratory insufficiency.Toxicology of common inorganic compounds.Toxicity of metals, nonmetals and metalloids.Poisonous plant-cyanogenic, nitrate and oxalate producers.Mycotoxins :aflatoxin, rubratoxin, ergot. Toxic ferns.Venoms from snakes, scorpions, toads, etc. and treatment."]
      },
      {
        "num": 11,
        "title": "Ecotoxicology",
        "paragraphs": ["Toxicity of pesticides, fungicides, weedicides, fertilizers on biosphere. Chemical warfare agents and radiation hazards.Toxicity from food additives, preservatives.Statutory regulation on agrochemical formulation and their uses. Recent advances in evaluation of cytotoxicity, immunotoxicity, teratogenicity, mutagenicity, embroyotoxicity."]
      },
      {
        "num": 12,
        "title": "Miscellaneous Topics",
        "paragraphs": ["Drugs promoting growth and production. Agents used for doping and restraining of wild animals. Euthanising agents. Drug control and regulation."]
      }
    ]
  },
  {
    "code": "28",
    "title": "ANIMAL REPRODUCTION, GYNAECOLOGY & OBSTETRICS",
    "units": [
      {
        "num": 1,
        "title": "Veterinary Gynaecology",
        "paragraphs": ["Biology of sex. Development of female genitalia.Functional anatomy of female reproductive system of farm animals.Growth, puberty and sexual maturity.Reproductive cycles (oestrous cycle) in female farm animals.Oogenesis and _folliculogenesis.Follicular dynamics and ovulation.Transport and survival of gametes, fertilization, cleavage, implantation and maternal recognition of pregnancy.Sex determination and differentiation, Development of foetus and foetal membranes.Period of embryo and period of fetus, Teratology of fetus, Placentaclassification and functions.Gestation and pregnancy diagnosis in farm animals."]
      },
      {
        "num": 2,
        "title": "Reproductive Endocrinology",
        "paragraphs": ["Reproductive hormones, classification, synthesis, chemical composition and mechanism of action. Hypothalamus, pituitary, thyroid, gonadotropic, gonadal, placental and pineal gland hormones.Prostaglandins, pheromones, growth factors and hormone antagonists and _ their significance in animal reproduction. Hormonal assays. Hormonal regulation of male and female reproduction.Clinical uses of hormones."]
      },
      {
        "num": 3,
        "title": "Accidents during Gestation",
        "paragraphs": ["Pregnancy, Pseudocyesis, Ectopic pregnancy, Abnormalities of fertilization and foetal development, Superfecundation and superfetation. Abortion -— bacterial, viral, mycotic, protozoal, physical, toxic and miscellaneous causes, diagnosis and prevention, Dropsy of foetal membrane and foetus, Maceration, mummification, Pyometra, Antepartum vagino-cervical prolapse, Uterine torsion and displacement of uterus. Retained fetal membranes."]
      },
      {
        "num": 4,
        "title": "Veterinary Obstetrics",
        "paragraphs": ["Pelvis and pelvimetry. Parturition — Signs approaching parturition, initiation and stages of parturition, induction of parturition and postpartum period. Presentation, position and posture.Causes and forms of dystocia and its treatment.Epidural anaestheia. Obstetrical maneuvers including fetotomy and Caesarean section. Post-partum complications in domestic animals, retention of placenta, uterine proplapse, endometritis, metritis, septic metritis. Post parturient metabolic disorders."]
      },
      {
        "num": 5,
        "title": "Andrology",
        "paragraphs": ["Comparative anatomy of male reproductive system. Thermoregulation of testis and blood testis barrier, Growth, puberty and sexual maturity.Spermatogenesis including cycle of somniferous epithelium and spermatogenic wave.Sperm morphology and ultra-structure of spermatozoa, sperm transport, maturation and storage in male genital tract, Secretions of male reproductive tract including accessory glands and their role in reproduction, Sexual/mating behaviour. Training of young bulls for semen collection, Semen and its composition, biochemistry of semen and sperm metabolism, sperm abnormalities and its classification, sperm separation and spermatozoa karyotyping. Breeding soundness evaluation of bulls, testicular cytogram, routine semen analysis, advances in semen analysis techniques including fluorescent dyes."]
      },
      {
        "num": 6,
        "title": "Male Infertility",
        "paragraphs": ["Fertility, infertility and sterility in male domestic animals. Causes and forms of male infertility. Testicular hypoplasia, cryptorchid, testicular degeneration, orchitis, affections of epididymis, vas deference, penis, prepuce and accessory glands & their management, tumors of the male reproductive tract, nutritional infertility, Vices in the males. Libido problem and its management, fertility markers.Evaluation of male for breeding soundness, reproductive health status.Effect of parental drugs and vaccines on semen quality."]
      },
      {
        "num": 7,
        "title": "Frozen Semen Technology and Artificial Insemination",
        "paragraphs": ["History and development of artificial insemination. Advantages and disadvantages of AI and frozen semen, selection of bulls for AI purpose.Management of breeding bulls, methods of semen collection in different domestic animals, semen evaluation including latest techniques for evaluation of motility and fertilization.Ideal extenders, extenders for liquid semen.Preservation of semen at various temperatures.Processing and preservation of liquid semen.Extenders for frozen semen, principles and techniques of semen freezing. Cold shock and ultra-low temperature shock. Cryoprotectants.Semen additives.Evaluation of frozen semen.Transport and storage semen.Handling of frozen semen, Liquid nitrogen and its containers.Insemination techniques.Estrus and estrus detection tools, Planning and organization of semen bank."]
      },
      {
        "num": 8,
        "title": "Reproductive Technology",
        "paragraphs": ["Synchronization of oestrous cycle in domestic animals, control of ovulation. Embryo transfer technology – History, advantages and disadvantages, superovulation, collection, evaluation, preservation and transfer of oocytes / embryos.History of in vitro maturation and fertilization.Recovery of oocytes in vitro and in vivo, maturation, fertilization, culture, evaluation, preservation and transfer of oocytes / embryos.Micromanipulation of embryos.Embryo splitting and cloning. Stem cells and production of transgenic animals. Sex determination and gene insertion.Establishment of laboratory for ETT, IVM, IVF and IVC.Use of Ultrasonography, laparoscopy and ovum-pick technology in farm animals."]
      },
      {
        "num": 9,
        "title": "Infertility in Cows and Buffaloes",
        "paragraphs": ["Fertility, infertility and sterility. Fertility indices, Evaluation of herd fertility.Incidence and economic role of infertility, forms of infertility, congenital and hereditary defects, infectious diseases. Pathological conditions of ovary, oviduct, uterus, cervix and vulva. Management causes of infertility. Hormonal causes of infertility, anestrus, repeat breeding, cystic ovarian degeneration, sexual health control and reproductive health programmes. Breeding soundness examination of cows and buffaloes. sperm metabolism, sperm abnormalities and its classification, sperm separation and spermatozoa karyotyping. Breeding soundness evaluation of bulls, testicular cytogram, routine semen analysis, advances in semen analysis techniques including fluorescent dyes."]
      },
      {
        "num": 10,
        "title": "Reproduction and Infertility in Ovine/Caprine",
        "paragraphs": ["Puberty, sexual maturity, breeding season, oestrous cycle, Breeding and conception, gestation, parturition, periparturient and obstetrical complications. Synchronization of oestrous cycle.Embryo transfer.Causes of infertility and their management."]
      },
      {
        "num": 11,
        "title": "Reproduction and Infertility in Swine",
        "paragraphs": ["Oestrous cycle, synchronization of oestrous cycle, Hormonal control of reproduction. Various forms of infertility in swine and their management.Various obstetrical problems and their management."]
      },
      {
        "num": 12,
        "title": "Equine Reproduction",
        "paragraphs": ["Physiology and pathology of equine reproduction. Research techniques and methodology for the study of equine reproduction.Equine andrology.Reproductive behaviour and management of stallion.Semen collection, examination and artificial insemination. Pregnant mare behaviour. Application of modern reproductive techniques in equine reproduction.Equine infertility."]
      },
      {
        "num": 13,
        "title": "Canine and Feline Reproduction",
        "paragraphs": ["Functional anatomy of dog and cat reproductive system, oestrous cycle and endocrinology of oestrous cycle and detection of optimum breeding time. Exfoliative vaginal cytology.Methods of pregnancy diagnosis, contraception.Medical termination of pregnancy. Infertility in bitches, disorders of oestrous cycle, pseudopregnancy, pyometra, cystic endometrial hyperplasia, tumors of reproductive tract. Difficult whelping – types and methods of handling dystocia. Caesarean section.Ovarian hysterectomy.Peri-parturient complications.Semen collection, evaluation, techniques of artificial insemination, infertility in male including testicular tumors – cryptorchid, affections of prostate."]
      }
    ]
  },
  {
    "code": "29",
    "title": "VETERINARY SURGERY & RADIOLOGY",
    "units": [
      {
        "num": 1,
        "title": "General Surgery",
        "paragraphs": ["Current concepts of inflammation and its management. Asepsis and antisepsis in surgery.Disinfection and_ sterilization.Surgical bacteriology.Pre-, Peri and post-operative considerations.Physiopathology of burns, trauma, surgical stress and shock.Haemorrhage, haemostasis and administration of whole blood, blood extracts and plasma substitute. Acid — base and electrolytes imbalance. Rehydration and fluid therapy. Tissue repair including its biochemical aspects. Principles of tissue and organ transplantation.Tissue transplantation immunity.Sutures and suture materials.Operation theatre management. General surgical affections viz..abscess, cyst, haematoma, tumour, gangrene, sinus, fistula and hernia. Neurological examination, paralysis and its treatment.Surgical instrumentations. Care of critically ill patients. Cosmetic surgery.Skin grafting techniques in animals."]
      },
      {
        "num": 2,
        "title": "Anaesthesia",
        "paragraphs": ["History and instrumentation. Pre-anaesthetic considerations of patient.Selection of various anaesthetic and preanaesthetic agents and their effects on different body organs.Inhalant and non-inhalant anaesthetic agents including dissociative, neurolept and balanced anaesthesia and their administration in small and large animals.Monitoring of patient during anaesthesia.Anaesthetic emergencies and their management. Muscle relaxants. Local anaesthetic agents.Local and regional anaesthetic procedures.Anaesthesia for special surgical procedures and special disease conditions.Electronarcosis.Hypothermia. Acupuncture analgesia. Anaethesiaand methods of capture of zoo animals.Therapeutic usage of local anaesthetic agents and techniques.Methods of artificial ventilation."]
      },
      {
        "num": 3,
        "title": "Radiology",
        "paragraphs": ["Production and quality of X-rays; exposure factors and formulation of technique chart. Basics of radiation physics.Interaction of particulate and non-particulate radiations with matter.Radiographic artifacts and their prevention.Radiographic quality and factors affecting it. Radiographic features of diseases of musculo-skeletal, digestive, urogenital, cardiovascular, respiratory and lymphatic system of small and large animals. Radiation hazards.Radiation biology including its mechanism of action and effects on various organ systems.Radiation protection.Radiological contrast agents and common contrast radiographic procedures.Principles of radiotherapy and physiotherapy. Invasive and non-invasive imaging modalities viz. echocardiography, computed tomography, scintigraphy, magnetic resonance imaging, ultrasonography and subtraction angiography."]
      },
      {
        "num": 4,
        "title": "Orthopaedics and Lameness",
        "paragraphs": ["Physiological and biochemical considerations of bone. Osteogenesis and mineralization of bone. Bone research techniques.Circulation of long bones.Biomechanics of fractures. Etiology, classification and healing of fracture; factors affecting fracture healing. Complications of fractures and their management.Methods of internal and external fixations of fracture and factors governing selection of fixation methods.Effect of various internal fixation methods on physiology and blood circulation of bone. Bone grafts. Metallic and non-metallic materials in bone surgery and their biological behaviour.Surgical affection of vertebral column.Etiology, pathophysiology, diagnosis and treatment of affections of bones and joints.Technique of arthroscopy.Lameness and allied surgical conditions of fore and hind limbs. Various foot diseases. Affections of tendons, ligaments and their management.Relationship between conformation of the limbs, foot and its axis to soundness. Soundness and examination of horse for soundness"]
      },
      {
        "num": 5,
        "title": "Surgery of Head and Neck Region",
        "paragraphs": ["Etiology, diagnosis and surgical management of the affections of sinuses, horn, nasal and buccal cavity, teeth, tongue, salivary glands, larynx, pharynx, trachea and oesophagus. Surgical affections of eye lids, lacrimal apparatus, nictitating membrane, conjunctiva, cornea, sclera, chloroids, iris, retina, lens, optic nerve, aqueous and vitreous humours and other parts of eye and their management.Surgical affections and management of ear and guttural pouch."]
      },
      {
        "num": 6,
        "title": "Thoracic Surgery",
        "paragraphs": ["Various approaches for thoracic surgery in large and small animals. Physiological alterations following thoracotomy.Heart lung machine and its use in thoracic surgery.Different congenital and acquired surgical affections of thoracic wall and thoracic organs viz. lung, mediastinum, oesophagus, heart and diaphragm in large and small animals.Surgical diseases of the vascular and lymphatic systems."]
      },
      {
        "num": 7,
        "title": "Abdominal and Pelvic Surgery",
        "paragraphs": ["Different surgical approaches for abdomen. Hernia: etiology, pathophysiology and treatment. Various acquired and congenital surgical affections of abdominal organs viz. Traumatic reticulitis, abdomasal displacement, impaction of omasum, pyloric stenosis, gastric torsion, caecal dilation, intestinal obstruction, rectal and anal prolapse, and peritonitis. Colic in horse:- etiology, diagnosis and treatment. Affection of liver, spleen, kidney and urinary bladder their complications and surgical management.Urolithiasis, uraemia and their management.Surgery of male and female genital organs.Etiology, diagnosis and surgical management of the affections of udder, teat and tail."]
      }
    ]
  },
  {
    "code": "30",
    "title": "VETERINARY ANATOMY",
    "units": [
      {
        "num": 1,
        "title": "Comparative Osteology and Arthrology",
        "paragraphs": ["Structure, chemical composition and classification of bones, Bones of appendicular and axial skeleton of ox as a type and their comparison with those of horse, dog, pig and poultry, classification and detailed study of different joints of the body. Study of various indices for estimating race, sex and age of different animals.Basics of biomechanics of the locomotor system, Radiography of normal and developing bones."]
      },
      {
        "num": 2,
        "title": "Comparative Splanchnology",
        "paragraphs": ["Descriptive anatomy of various organs of digestive system and associated glands, respiratory system and associated glands and urinary system and associated glands of ox and their comparison with those of horse, dog, pig and poultry. Study of boundaries of thoracic, abdominal and pelvic cavities, pleura and peritoneum and their reflection. Complete study of various organs and associated glands of male and female genital systems, surgical sites for various operations and clinically significant areas for performing auscultation, percussion and for carrying out surgical procedures such as laryngotomy, oesophagotomy, gastrotomy, rumenotomy, cystotomy, urethrotomy, caesarian section, exploratory laparotomy, mammectomy, thoracotomy, thoracocentesis, etc."]
      },
      {
        "num": 3,
        "title": "Myology, Angiology, Neurology and Aesthesiology of Ox",
        "paragraphs": ["Classification of muscle fibres, origin, insertion and relations of muscles of different body parts. Topographic anatomy of the vascular system comprising of heart, arteries, veins and lymphatics.Study of various components of central nervous system, peripheral nervous system and autonomic nervous system. Complete study of the gross anatomy of various sense organs. Study of different nerve blocks, injections in different species of domestic animals, sites and enucleation of eyeball."]
      },
      {
        "num": 4,
        "title": "Histological and Histochemical Techniques",
        "paragraphs": ["Preparation of tissues for light microscopy using different fixatives, different staining methods for routine light microscopy, frozen sectioning techniques and staining methods for enzymes, carbohydrates, lipids, proteins, pigments etc. Silver staining techniques for nervous tissue."]
      },
      {
        "num": 5,
        "title": "General and Systemic Histology and Ultrastructure",
        "paragraphs": ["General: Light and ultra-structural details of animal cell, epithelial tissue, muscular tissue, connective tissue and nervous tissue. Systemic: Light and ultrastructure of different organs of digestive system, respiratory, lymphoid organs, endocrine organs, cardiovascular system, urogenital system, different sense organs, integumentary system and nervous system of ruminants with differential features among domestic animals."]
      },
      {
        "num": 6,
        "title": "Developmental Anatomy",
        "paragraphs": ["Gametogenesis, fertilization, cleavage and gastrulation, development of foetal membranes and placenta in domestic animals, histogenesis of nervous system, sense organs, endocrine organs and cardiovascular system, embryonic development of digestive, respiratory, urogenital and musculoskeletal system."]
      },
      {
        "num": 7,
        "title": "Principles and Applications of Biomechanics",
        "paragraphs": ["Biomechanics, its definition and scope with reference to anatomy and physiology of domestic animals and musculo-skeletal dynamics. Locomotion and clinical applications, biomechanics of cortical and trabecular bones, biomechanics of fracture fixation, instrumentation and techniques in locomotion and their application in lameness."]
      },
      {
        "num": 8,
        "title": "Avian Anatomy",
        "paragraphs": ["Gross and microscopic features of different body systems of domestic fowl."]
      },
      {
        "num": 9,
        "title": "Neuroanatomy",
        "paragraphs": ["Gross and microscopic anatomy of the brain and spinal cord, various cranial and spinal nerves along with their associated nuclei and ganglia, motor and sensory pathways, different ascending and descending tracts of brain and spinal cord and autonomic nervous system."]
      },
      {
        "num": 10,
        "title": "Endocrine Anatomy",
        "paragraphs": ["Advanced gross and microscopic anatomy of the hypothalamus and pituitary gland, thyroid, parathyroid, thymus, adrenal glands, islets of Langerhans, pineal body and other tissues associated with endocrine secretions."]
      },
      {
        "num": 11,
        "title": "Theory and Applications of Electron Microscope",
        "paragraphs": ["Introduction and principles of electron microscopy, methods for transmission electron microscopy and scanning electron microscopy."]
      },
      {
        "num": 12,
        "title": "Histoenzymology and Immunocytochemistry",
        "paragraphs": ["Classification of enzymes – principles of enzymes, histochemistry methods; Substrates – combination–coupling azo-dye methods –capture reagents, localization of enzymes and controls in enzyme histochemistry. Fluorescence microscopy in enzyme histochemistry, immunohistochemistry- principles and techniques."]
      },
      {
        "num": 13,
        "title": "Applied Embryology and Teratology",
        "paragraphs": ["Principles of experimental embryology and teratology, factors affecting the developmental mechanisms of embryo. Use of organizer implants, chemical and hormonal preparations in the developmental models and available literature on teratogenic experimentation."]
      },
      {
        "num": 14,
        "title": "Functional Veterinary Anatomy",
        "paragraphs": ["The relationship of structure to form and function, the relationship of structure for adaptation and behaviour and in relation to clinical conditions/ applications."]
      },
      {
        "num": 15,
        "title": "Gross Anatomy of Laboratory Animals",
        "paragraphs": ["Study of different organs of digestive system of different laboratory animals, detailed study of urinary, male and female reproductive systems of different laboratory animals, complete study of respiratory system of different laboratory animals, study of organs of circulation and nervous system of different laboratory animals. Descriptive anatomy of endocrine glands of different laboratory animals."]
      }
    ]
  },
  {
    "code": "31",
    "title": "VETERINARY PHYSIOLOGY",
    "units": [
      {
        "num": 1,
        "title": "Cellular Basis of Animal Physiology",
        "paragraphs": ["Animal cell ultra-structure, composition and functions. Physio-chemical laws and membrane phenomena. Body fluid and its dynamics. Transport through biological membranes."]
      },
      {
        "num": 2,
        "title": "Blood and Circulation",
        "paragraphs": ["Composition of blood, structure & functioning of its constituents. Hematopoiesis. Blood coagulation and anticoagulants. Hemoglobin and its polymorphism. Anaemias. Reticulo- endothelial System. Body defense mechanism and immunogenesis. Electrophysiology of heart. Electro-cardiography — Principles and interpretation. Hemodynamics and concerned biophysical principles. Capillary fluid exchange, microcirculation and lymphatic circulation. Neural and humoral control of heart and blood vessels. Cardiac Output and vascular reflexes. Autoregulation mechanism in the heart, Regional circulation — coronary, pulmonary, cerebral, muscle, kidney and skin. Blood brain barrier. Circulatory shock and hypertension and cardiac failure."]
      },
      {
        "num": 3,
        "title": "Respiration",
        "paragraphs": ["Mechanics of respiration. Neural and chemical control of respiration. Lung capacity and volumes. Gaseous transport and exchange. Hypoxia. Physiology of hypo-barrism and high altitude. Work and exercise physiology."]
      },
      {
        "num": 4,
        "title": "Excretion",
        "paragraphs": ["Modern concepts of urine formation. Control of renal circulation. Secretion and absorption in renal tubules. Regulation of acid-base balance by blood buffers, lungs and kidneys. Hormonal and renal regulation of body fluids dynamics and electrolyte balance. Physiology of micturition. Uremia and other renal disorders."]
      },
      {
        "num": 5,
        "title": "Digestion",
        "paragraphs": ["Control of motility and secretion of alimentary canal. Gastric hormones and reflexes in the control of digestive functions. Control of rumen motility. Digestion in ruminant and monogastric animals. GI motility and absorption from rumen and the digestive tract. Manipulation of rumen microflora to enhance fibre digestion and microbial protein synthesis. Nitrogen recycling and rumen bypass mechanisms. Post-ruminal digestion. Physiology of rumen disorders."]
      },
      {
        "num": 6,
        "title": "Muscle Physiology",
        "paragraphs": ["Muscle types and their intra-cellular contractile mechanisms. Electrophysiology of muscles. Neuromuscular junction. Excitation contraction coupling, its biochemical and ionic mechanisms. Molecular basis of muscle contraction. Rigor mortis and muscle fatigue."]
      },
      {
        "num": 7,
        "title": "Nervous System",
        "paragraphs": ["General organization of nervous system. Neurone structure and function. Excitability and transmission of impulse in neuron and muscle. Junctional transmission. Neuro-transmitters. Reflex action. Initiation of impulses from sense organ/receptors. Functions of spinal cord, brain stem and cerebellum. Limbic system and cerebral cortex. Hypothalamus and its autonomic functions in endocrine and visceral regulation. Ascending and descending tracts. Cerebral cortex, its role in motor and sensory functions. Physiology of learning and memory. Physiology of pain. Special senses (hearing, vision, taste, smell etc.)."]
      },
      {
        "num": 8,
        "title": "Endocrinology",
        "paragraphs": ["Hormones. Hormone receptors. Mechanism of hormone action at cellular and subcellular levels. Feedback control of hormone secretion. Hypothalamic – hypophyseal axis. It should include (i) Hypothalamic – hypophyseal axis controlling secretions from thyroid, parathyroid, adrenal and gonads, (ii) Endocrine control of general metabolism. Hypothalamic releasing and inhibiting factors. Pineal gland and its hormones. Hormones of hypophysis and all other endocrine glands. Mechanisms of different hormone actions. GI hormones. Endocrine disorders."]
      },
      {
        "num": 9,
        "title": "Reproduction and lactation",
        "paragraphs": ["Gonadal hormones and their functions in male and female. Neuroendocrine-gonadal axis and feedback regulation. Male spermatogenesis. Accessory sex glands. Sexual behaviour erection, ejaculation etc. Semen evaluation. Factors affecting reproduction. Artificial insemination – collection, preservation and transport and semen diluents. Freezing of semen. Oogenesis. Follicular development. Ovulation. Corpus luteum. Reproductive cycles in animals. Factors affecting reproductive cycles. Female reproductive hormones. Oestrous synchronization, super- ovulation. Sperm capacitation and acrosomal reaction. Sperm and ovum transport in female genital tract. Fertilization. Implantation. Maternal recognition of pregnancy, Maintenance of pregnancy and its hormonal control. Physiology of placenta. Physiology of parturition and its hormonal control. Embryo transfer – collection, preservation, transport and transfer of embryos. Oocyte culture. In vitro fertilization. Mammary gland growth before puberty, during pregnancy and after parturition and its hormonal control. Lactation-Hormonal control of mamogenesis, lactogenesis and galactopoiesis. Milk let-down and persistency of milk secretion. Physiology of cessation of lactation and transition period. Physiology of cessation of lactation and transition period. Physiology of cessation of lactation and transition period. Mammary gland involution. Milk precursors, synthesis of milk constituents and factors affecting it. Mastitis Methods of studying mammary uptake of nutrients, Ultrastructure of lactating mammary gland. Milk composition in different animals."]
      },
      {
        "num": 10,
        "title": "Physiology of Growth",
        "paragraphs": ["Concept and definition. Growth regulation and factors affecting prenatal and post-natal growth. Role of growth in production. Growth curve and growth measurement, body conformation."]
      },
      {
        "num": 11,
        "title": "Climate Physiology",
        "paragraphs": ["Physiology of climatic stress. Adaptation and acclimatization. Effects of stress on production and reproduction. Neuro-hormonal regulation of body temperature in homeotherms. Mechanism of adaptation. Photoperiodicity and biological rhythms. Design of shelters / animal houses for different class of livestock for different climate conditions. Heat stress alleviation tools, physiological and biochemical markers of thermal stress"]
      }
    ]
  },
  {
    "code": "32",
    "title": "VETERINARY BIOCHEMISTRY",
    "units": [
      {
        "num": 1,
        "title": "",
        "paragraphs": ["Scope of Biochemistry and molecular biology in animal sciences. Structural and functional organization of prokaryotic and eukaryotic cells, viruses and bacteriophages. Compartmentalization of metabolic processes within the cell and fractionation of subcellular components. Structure and functions of biomembranes with special reference to active transport of ions and metabolites. Chromatin structure. Molecular aspects of cell division and cell cycle. Cellular regulation, development and differentiation. pH, water, Henderson-Hasselbalch equation, buffers, Extra and intracellular communication."]
      },
      {
        "num": 2,
        "title": "",
        "paragraphs": ["Structure and properties of biologically important carbohydrates including storage and structural polysaccharides, mucopolysaccharides, blood group substances, peptidoglycans and bacterial polysaccharides. Structure and properties of fatty acids, acyl glycerol, glycerophospholipids, sphingolipids, glycolipids, sulfolipids, aminolipids, sterols, bile acids and prostaglandins. Basic principles of isolation, estimation and analysis of carbohydrates and lipids."]
      },
      {
        "num": 3,
        "title": "",
        "paragraphs": ["Aminoacids, structure and properties. Primary, secondary, tertiary and quaternary structure of proteins. Glycoproteins, lipoproteins, nucleoproteins, fibrous and globular proteins. Structure and functions of immunoglobulins, myoglobin and hemoglobin. Physical and chemical properties of proteins. Structure of different types of nucleic acids. Acid base properties, sedimentation behaviour, hyperchromic effect, base sequencing and restriction analysis of DNA. General description of cell culture, hybridoma and animal cloning techniques. Computer applications in molecular biology, primer designing, sequence analysis and phylogenetic analysis."]
      },
      {
        "num": 4,
        "title": "",
        "paragraphs": ["Major classes of enzymes, general properties, kinetics and mechanism of their action. Activation energy and transition state. Coenzymes and cofactors. Regulation of enzyme activity and enzyme inhibition. Isoenzymes and enzymes of clinical significance. Applications and scope of enzymes in bioprocess technology and genetic engineering."]
      },
      {
        "num": 5,
        "title": "",
        "paragraphs": ["Bioenergetics, biological oxidation, respiratory chain and oxidative phosphorylation. Citric acid cycle and ATP generation. Glycolysis, Kreb’s cycle,pentose phosphate pathway and gluconeogenesis, cori cycle, glycogenolysis and glycogenesis. Biosynthesis and oxidation of fatty acids. Volatile fatty acids as source of energy in ruminants. Ketogenesis and cause of ketosis in ruminants. Biosynthesis of sterols and phospholipids. Catabolism of amino acids, transamination and determination, urea cycle. Integration of carbohydrate, lipid and amino acid metabolism. Conversion of amino acids into other bioactive compounds. Biosynthesis of nutritionally non-essential amino acids. Metabolism of purines and pyrimidines. Disorders of lipid, carbohydrate, nucleic acid and amino acid metabolism. Inborn errors of metabolism and scope of gene therapy in combating genetic disorders."]
      },
      {
        "num": 6,
        "title": "",
        "paragraphs": ["Mechanism of storage, transmissions and expression of genetic information. DNA replication and control of gene expression in prokaryotes and eukaryotes. RNA synthesis and factors regulating transcription. Biosynthesis of proteins. Features of genetic code in prokaryotes and eukaryotes. Wobble hypothesis, post-translational modification, degeneracy and regulation of translation. Basic principles of recombinant DNA technology and its scope in animal health and production. Recombinant proteins and vaccines, safety, ethical issues and IPRs in molecular biology."]
      },
      {
        "num": 7,
        "title": "",
        "paragraphs": ["Fundamental principles of nutrition, nutritional requirements, balanced diet, nutritive value of foods, importance of dietary fiber, assessment of protein quality, deficiency diseases and metabolic disorders; diabetes, food toxins; Structure and metabolic functions of water soluble and lipid soluble vitamins. Trace elements and their role in biological processes. Deficiencies and nutritional significance of vitamins and trace elements in domestic animals and poultry, nutraceuticals & probiotics. General description of nature of hormones, receptors and mechanisms of their action. Feedback mechanisms. Metabolic function of different hormones and associated disorders due to hypo or hyper secretions of major endocrine glands viz. pituitary, thyroid, adrenal, pancreas and gonads. Growth factors and their role."]
      },
      {
        "num": 8,
        "title": "",
        "paragraphs": ["Blood composition and biochemical constituents of erythrocytes, leucocytes and platelets. Important plasma proteins and their functions. Haemoglobin in oxygen and carbon dioxide transport. Role of kidneys in acid base balance. Composition and metabolism of muscle, connective, tissue, cartilage, bone, nervous, tissue, adipose tissue and mammary tissue. Clinical significance of iron, iodine calcium and phosphorus metabolism in domestic animals and poultry. Biochemical tests for hepatic and renal functions. Urine composition and analysis."]
      },
      {
        "num": 9,
        "title": "",
        "paragraphs": ["Basic principles and use of latest photometric, chromatographic, electrophoretic and radioisotopic methods of biochemical analysis. Chromatography: partition, ion-exchanges, adsorption and affinity, TLC, HPTLC, HPLC, Gel Filtration and GLC. Electrophoresis: PAGE, SDG PAGE, agarose gel electrophoresis and isoelectrofocusing; Blotting techniques; Electroblotting, Northern, Southern and Western blotting; Radiotracer techniques: beta and gamma emitters and their detection, solid and liquid counting, autoradiography and phosphor image analysis, isotope dilution technique; Binding assays: RIA and ELISA; Spectroscopy: UV- visible, fluorescence, ORD, CD, NMR, ESR and Mass; PCR & RT-PCR. Methods of isolation, nutritionally non-essential amino acids. Metabolism of purines and pyrimidines. Disorders of lipid, carbohydrate, nucleic acid and amino acid metabolism. Inborn errors of metabolism and scope of gene therapy in combating genetic disorders."]
      },
      {
        "num": 10,
        "title": "",
        "paragraphs": ["Environmental pollution in relation to animal health and production. Biotechnology in pollution control. Biochemical basis of pollutant tolerance, host defence mechanisms including antigenic and non-antigenic interactions. Free radicals, carcinogenesis and role of liver and kidneys in detoxification. Oncogenes and mechanism of immunosuppression in cancer therapy and organ transplantation."]
      },
      {
        "num": 11,
        "title": "",
        "paragraphs": ["Overview of the immune system, cells and organs of immune system, Innate and adaptive immune system Cells and molecules involved in innate and adaptive immunity, antigens, antigenicity and immunogenicity. B and T cell epitopes, structure and function of antibody molecule, .generation of antibody diversity, monoclonal antibodies, antibody engineering, antigen-antibody interactions, MHC molecules, antigen processing and presentation, activation and differentiation of B and T cells, B and Tcellreceptors, humoral and cell-mediated immune responses, primary and secondary immune modulation,the complement system, Toll-like receptors, cell-mediated effector functions, cytokines, Hypersenstive reaction, autoimmunity and vaccines."]
      }
    ]
  },
  {
    "code": "33",
    "title": "VETERINARY BIOTECHNOLOGY",
    "units": [
      {
        "num": 1,
        "title": "Biomolecules and their Interaction Relevant to Biology",
        "paragraphs": ["Structure and function of biomolecules (carbohydrates, lipids, proteins, nucleic acids and vitamins). Stabilizing interactions (Van der Waals, electrostatic, hydrogen bonding, hydrophobic interaction, etc.). Basics of biophysical chemistry (pH, buffer, reaction kinetics, thermodynamics, colligative properties). Principles of catalysis, enzymes and enzyme kinetics, enzyme regulation, mechanism of enzyme catalysis, isozymes. Conformation of proteins (Ramachandran plot, secondary structure, domains, motif and folds). Types of nucleic acids (helix A, B, Z DNA), (types of coding and noncoding RNA). Stability of proteins and nucleic acids. Metabolism of carbohydrates, lipids, amino acids and nucleotides."]
      },
      {
        "num": 2,
        "title": "Cell Biology",
        "paragraphs": ["Membrane structure and function (Structure of model membrane, lipid bilayer and membrane protein diffusion, osmosis, ion channels, active transport, membrane pumps, mechanism of sorting and regulation of intracellular transport, electrical properties of membranes). Structural organization and function of intracellular organelles (Cell wall, nucleus, mitochondria, Golgi bodies, lysosomes, endoplasmic reticulum, peroxisomes, plastids, vacuoles, chloroplast, structure & function of cytoskeleton and its role in motility). Organization of genes and chromosomes in Bacteria and eukaryotes (Operon concept in bacteria, unique and repetitive DNA, interrupted genes, gene families, structure of chromatin and chromosomes, heterochromatin, euchromatin, mobile genetic elements). Cell division and cell cycle (Mitosis and meiosis, their regulation, steps in cell cycle, regulation and control of cell cycle). Specialised cell and tissue culture in animal science: Sperm cell Oocyte. In-vitro fertilization. Transgenesis. Stem cell: Embryonic and somatic stem cell. Microbial Physiology (Growth yield and characteristics, strategies of cell division, stress response)"]
      },
      {
        "num": 3,
        "title": "Fundamental Cellular Processes",
        "paragraphs": ["DNA replication, repair and recombination (Unit of replication, enzymes involved, replication origin and replication fork, fidelity of replication, extrachromosomal replicons, DNA damage and repair mechanisms, homologous and site-specific and cre lox recombination). RNA synthesis and processing (transcription factors and machinery, formation of initiation complex, transcription activator and repressor, RNA polymerases, capping, elongation, and termination, RNA processing, RNA editing, splicing, and polyadenylation, structure and function of different types of RNA, RNA transport). Protein synthesis and processing (Ribosome, formation of initiation complex, initiation factors and their regulation, elongation and elongation factors, termination, genetic code, aminoacylation of tRNA, tRNA-identity, aminoacyl tRNA synthetase, and translational proof-reading, translational inhibitors, Post- translational modification of proteins). Control of gene expression at transcription and translation level (regulating the expression of phages, viruses, prokaryotic and eukaryotic genes, role of chromatin in gene expression and gene silencing). Epigenetic regulation of gene expression."]
      },
      {
        "num": 4,
        "title": "Cell Communication and Cell Signalling",
        "paragraphs": ["Cell signaling Hormones and their receptors, cell surface receptor, signaling through G-protein coupled receptors, signal transduction pathways, second messengers, regulation of signaling pathways, bacterial and plant twocomponent systems, light signaling in plants, bacterial chemotaxis and quorum sensing. Cellular communication Regulation of hematopoiesis, general principles of cell communication, cell adhesion and roles of different adhesion molecules, gap junctions, extracellular matrix, integrins, neurotransmission and its regulation. Cancer Genetic rearrangements in progenitor cells, oncogenes, tumor suppressor genes, cancer and the cell cycle, virus-induced cancer, metastasis, interaction of cancer cells with normal cells, apoptosis, therapeutic interventions of uncontrolled cell growth. Cellular and viral oncogenes. Innate and adaptive immune system Cells and molecules involved in innate and adaptive immunity, antigens, antigenicity and immunogenicity. B and T cell epitopes, structure and function of antibody molecules. generation of antibody diversity, monoclonal antibodies, antibody engineering, antigen-antibody interactions, MHC molecules, antigen processing and presentation, activation and differentiation of B and T cells, B and T cell receptors, humoral and cell-mediated immune responses, primary and secondary immune modulation, the complement system, Toll-like receptors, cell-mediated effector functions, inflammation."]
      },
      {
        "num": 5,
        "title": "Molecular Biology and Recombinant DNA methods",
        "paragraphs": ["Basics of DNA, RNA and Proteins: Isolation and purification of RNA , DNA (genomic and plasmid) and proteins, different separation methods. Analysis of RNA, DNA and proteins by one and two dimensional gel electrophoresis, Isoelectric focusing gels. Gene manipulation: Molecular cloning of DNA or RNA fragments in bacterial and eukaryotic systems. Expression of recombinant proteins using bacterial, animal and plant vectors. Isolation of specific nucleic acid sequences. Generation of genomic and cDNA libraries in plasmid, phage, cosmid, BAC and YAC vectors. In vitro mutagenesis and deletion techniques, gene knock out in bacterial and eukaryotic organisms. Sequencing: Protein sequencing methods, detection of post translation modification of proteins. DNA sequencing methods, strategies for genome sequencing and Next Generation DNA sequencing principles. Gene expression: Methods for analysis of gene expression at RNA and protein level, large scale expression, such as micro array based techniques. DNA fingerprinting, RFLP, RAPD and AFLP techniques. Recombinant vaccine and vaccine based on pathogen genome."]
      },
      {
        "num": 6,
        "title": "Animal Tissue Culture and Hybridoma Technology",
        "paragraphs": ["Development of cell (tissue) and organ culture techniques. Nutrient requirements of mammalian cells. Media for culturing cells. Growth supplements. Primary cultures. Established cell lines. Stationary, Roller and Suspension culture techniques. Large-scale production of cells using bioreactors, microcarriers and perfusion techniques. Characterisation and maintenance of cells, karyotyping, cryopreservation and revival. Detection of contaminants in cell cultures. Isolation and culture of lymphocytes. Application of cell and organ cultures. Micromanipulation of cells. Cell cloning. Cell fusion and Somatic cell hybrids. Principles and methods of hybridoma technology. Production and characterization of monoclonal antibodies."]
      },
      {
        "num": 7,
        "title": "Embryo Transfer and Related Techniques",
        "paragraphs": ["Induction of superovulation. Embryo collection and evaluation. Embryo splitting. Embryo sexing. Embryo transfer. Advantages of embryo transfer in farm animals. In vitro fertilization. Embryo cloning. Nuclear transplantation. Production of transgenic animals and gene farming. Identification and transfer of gene influencing production and disease resistance."]
      }
    ]
  },
  {
    "code": "67",
    "title": "AGRICULTURAL EXTENSION EDUCATION",
    "units": [
      {
        "num": 1,
        "title": "Fundamentals of Extension Education and Programme Planning",
        "paragraphs": ["Extension Education — Meaning, objectives, concepts, principles and philosophy. Adult Education and Distance Education. Steps in Extension Teaching-Teaching Learning process and Extension approaches of ICAR. Pioneering Extension efforts and their implications in Indian Agricultural Extension -ICAR and SAU, State Departments Extension system and NGOs. Community development and Poverty Alleviation Programmes — SGSY, SGRY, PMGSY, DPAP, DDP, CAPART — Employment Generation Programmes — NREGP, Women Development Programmes — ICDS, MSY, RMK, Problems in Rural Development. National level agricultural development programmes - NADP, NVAE&T, NFSM, Prime Minister seven point strategies for doubling the income of farmers and ARYA. Extension efforts and Rural Development Programmes in pre-independence era (Sriniketan, Marthandam, Firka Development scheme, Gurgaon Experiment, Sevagram, IVS,GMFC) Post — independence era(Etawah pilot project, Nilokheri Experiment, CDP, NES, IAAP, IADP, HY VP, MCP, IRDP, ICDS, DWCRA, TRYSEM, IAY, JRY, SFDA, MFAL). Ongoing development programmes in Agriculture/ Rural/ Animal Husbandry launched by ICAR/Govt. of India (T & V System, BBES, KVK, ATIC, ATMA, NAAP, NATP, NARP, NAIP, NADP, SADP, MGNREGS, PM Kisan, ARYA, NMAET, PMFBY).Different Approaches in Extension- PRA, RRA, PTD, PLA, FAR, PAME, AEA, FSRE, Market — Led — Extension, Farmers’ Field School, Kisan Call Centers and ATMA. Programme Planning —Steps, Principles. Monitoring and Evaluation- Steps, Keys and Principles"]
      },
      {
        "num": 2,
        "title": "Extension Methods & Farm Journalism",
        "paragraphs": ["Extension Methods — Definition, Individual, group and mass approaches in extension, audio- visual aids- classification, selection, use and production. Traditional media for communication in development programmes. Modularized communication- concept, approach, need, process of designing instruction for transfer of communication. Basics of agricultural journalism, types of publications — bulletins, folders, leaflets, booklets, newsletters, popular and scientific articles. Selection, planning and use of different extension teaching methods like demonstration, exhibition, farmers fairs, field days, tours, extension literature, etc. Preparation and presentation of different projected and non-projected audio-visual aids. Public speaking. Preparation of radio/video script. Principles of photography and its use in extension."]
      },
      {
        "num": 3,
        "title": "Information & Communication Technologies and Development Communication",
        "paragraphs": ["Communication — models, types, elements, characteristics and barriers, Modern extension approaches( Private Extension, PPP, Market and Farmer led Extension, Group approaches — FIGs, CIGs, FPOs and ICT enabled extension), Transfer of Technology — Models, Development Communication— Theories. ICT and Development Communication — Role in abridging Digital divide. Concept of ICT and its role in agriculture and rural development. ICT tools- print and electronic media- Satellite Radio, Community Radio, Internet Radio, Television, Interactive Television, Newspapers, e-publications, e-mail, Internet, Multimedia, Mobile phony, Video and teleconferencing, computer-assisted instructions, web technologies – Web portals, Mobile apps and Social Media tools,e-learning- information resources, information kiosks, sharing and networking. Types of network – PAN, LAN, WAN. AGRISNET, AKIS, Indian National Agricultural Research database. ICT programmes in agriculture and allied sectors - Problems and prospects. Artificial Intelligence in Agricultural Extension- Expert system, Decision Support System."]
      },
      {
        "num": 4,
        "title": "Training and Human Resource Development",
        "paragraphs": ["Human Resource Development – Meaning & importance. Steps in HRD- Recruitment, Induction Staff Training and Development, Career planning; Social and Organizational Culture: Indian environment perspective. Organizational and Managerial values and ethics, organizational commitment; Motivation- Theories – Maslow’s hierarchy of needs, techniques & productivity. Job description , Job analysis and Performance appraisal. Human Resource management: Collective bargaining, Negotiation skills, Human Resource Accounting (HRA): Information Management for HR.: Collective behaviour, learning, and perception; Stress and coping mechanisms. Communication and Feedback and Inter personal processes & interpersonal styles. Organizational communication, Team building Process and functioning, Conflict management, Collaboration and Competition. HRD & role of supervisors: Task Analysis, Capacity Building, Counseling and Mentoring; Role of a Professional Manager. Task of a Professional Manager. Managerial skills and Soft Stills required for Extension workers. Decision Making: Decision making models, Management by Objective. Leadership styles – Group dynamics. Training – Meaning, types, models, methods and evaluation, techniques for trainees’ participation."]
      },
      {
        "num": 5,
        "title": "Research Methodology in Extension Education",
        "paragraphs": ["Science – Four methods of knowing things. Research – Meaning, importance, Types and methods of Research – Fundamental, Applied and Action research, Exploratory, Descriptive, Diagnostic, Evaluation, Experimental, Analytical, Historical, Survey and Case Study. Different steps in scientific research– selection of problem, hypothesis, review of literature, objectives, variables and types, different data collection tools, Sampling techniques and different statistical analysis. Measurement – Meaning, postulates and levels of measurement, Steps in test construction, Item writing and Item analysis. Research Designs– types, MAXMINCON Principle. Meaning and Types of Reliability & validity, Rating scales, Observation, Case studies. Social survey – Meaning, objectives, types and steps. Data processing – meaning, coding, preparation of master code sheet, Analysis and tabulation of data – Parametric and Non- Parametric statistical tools. Report writing – Meaning, guidelines to be followed in scientific report writing, References in reporting."]
      },
      {
        "num": 6,
        "title": "Diffusion and Adoption of Innovations",
        "paragraphs": ["Diffusion – Elements, Innovation- Development process; Adoption – Process, Stages; Innovation decision process- Types of innovation decision-Optional, collective and authoritative and contingent; Consequences of innovation decisions- Desirable or undesirable, direct or indirect, anticipated or unanticipated consequences. Innovativeness – concept and types; Adopter categories- Characteristics of adopter categories, Attributes of innovation, Rate of adoption of innovation and barriers in adoption process, Factors influencing rate of adoption; Diffusion effect, Over adoption, Re-invention; Opinion leadership- Measurement and characteristics of opinion leaders- Monomorphic and polymorphic opinion leadership. Models and theories of diffusion- One step flow model, Hypodermic Needle model, Multi-step flow of innovation. Concept of homophily and heterophily and their influence on flow of innovation, Decision making-Meaning, definition and theories , Process and steps and factor influencing of decision making- Role of Change Agents."]
      },
      {
        "num": 7,
        "title": "Management in Extension",
        "paragraphs": ["Management – Meaning, concept, nature and importance, Approaches to management, Levels of management, Extension Management - Concept, Importance, Principles and functions of management, Planning – Concept, Nature, Importance, Types. Change Management- Decision making – Concept, Types of decisions - Steps in Decision Making Process, Organizing - Meaning of Organization, Concept, principles, Span of Management, Departmentalization, Authority and responsibility, Delegation and decentralization, line and staff relations Management by Objective (MBO) and Total Quality Management (TQM). Logical Frame Working (LFW) and Project Management Techniques. Personal management, scope of Agribusiness Management and Institutions - National Institute of Agricultural Extension and Management (MANAGE). Indian Institute of Plantation Management (IIPM), NIRD, EEl and NAARM. Monitoring, evaluation and impact analysis of extension programmes. Critical analysis of organizational set up of extension administration at various levels."]
      },
      {
        "num": 8,
        "title": "Entrepreneurship Development",
        "paragraphs": ["Entrepreneurship – Concept, characteristics, Approaches, Theories and Need. Agri – entrepreneurship – Concept, characteristics, Nature and importance for Sustainable Livelihood. Traits of entrepreneurs. Leadership, Decision making, Planning, Organizing, Coordinating and Marketing, Types of Entrepreneurs. Stages of establishing enterprise, steps to be considered in setting up an enterprise, Project Management and Appraisal – Market, Technical, Financial, Social Appraisal of Projects. Micro enterprises – Profitable Agri- enterprises in India – Agro Processing, KVIC industries. Micro financing – meaning, Sources of Finance, Banks, Small scale industries development organizations. Marketing for enterprises – Product sales and promotion."]
      },
      {
        "num": 9,
        "title": "Market - Led Extension",
        "paragraphs": ["Agricultural marketing- Concept. Market led extension – Dimensions, emerging perspectives issues and challenges. Development of a marketing plan, pricing concepts and pricing strategy; Consumer behaviour; Market Intelligence, Supply Chain Management, Marketing communication and promotional strategies; Marketing research process; Agricultural trade liberalization and its impact; International marketing opportunities; Implications of AOA, TRIPS and IPR agreements on agriculture; Agreement on SPS and TBT. Commodity features marketing. Public private linkages in market led extension; FPOs and SHG in market led extension; Contract farming."]
      },
      {
        "num": 10,
        "title": "Gender Sensitization and Empowerment",
        "paragraphs": ["Gender concepts, Gender roles, gender balance, status, need and scope; Gender analysis – Tools and Techniques. Gender development policies of Govt. of India – The historical evolution.Developmental programmes for women; Gender mainstreaming in agriculture and allied sectors. Gender budgeting. Women empowerment – Dimensions; Women empowerment through SHG approach; Women entrepreneurship and its role. Public Private Partnership for the economic empowerment of women; Building rural institution for women empowerment; Women rights, issues and development."]
      }
    ]
  }
];
