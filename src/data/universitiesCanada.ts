import { UniversityProfile } from '../types/foundation';
import { buildDirectoryEntry } from './universityBuilder';

/**
 * INDEPENDENT CANADA UNIVERSITY DATABASE — VERIFIED EXPANSION ROSTER
 *
 * Official national roster sources:
 * Universities Canada (public member institutions), U15 Group of Canadian Research Universities,
 * and Polytechnics Canada (all 13 member polytechnics and institutes of technology).
 * Official international admissions portal: EduCanada (https://www.educanada.ca)
 *
 * Data Integrity Note:
 * Existing richly audited Canadian university profiles (UofT, Waterloo, UBC, McGill, Alberta,
 * SFU, McMaster, Queen's, Université de Montréal) remain intact in their primary modules.
 * This module adds verified real universities and polytechnics with exact city/province and
 * official .ca / .on.ca / .com domains. Unaudited tuition, deadlines, scholarships, and CS
 * availability are explicitly flagged as "Needs verification" and NEVER fabricated.
 */

type CanadaRow = [
  id: string,
  name: string,
  city: string,
  region: string,
  officialDomain: string,
  networkLabel: string,
  teachingLanguage?: 'English' | 'French' | 'Bilingual'
];

const CA_PORTAL_NAME = 'EduCanada';
const CA_PORTAL_URL = 'https://www.educanada.ca';
const CA_SOURCE_NAME = 'Universities Canada / Polytechnics Canada';
const CA_SOURCE_URL = 'https://univcan.ca/universities/member-universities/';

const ROWS: CanadaRow[] = [
  // Remaining U15 Research Universities
  ['uni-ca-western', 'Western University', 'London', 'Ontario', 'uwo.ca', 'U15 · Universities Canada'],
  ['uni-ca-uottawa', 'University of Ottawa', 'Ottawa', 'Ontario', 'uottawa.ca', 'U15 · Universities Canada', 'Bilingual'],
  ['uni-ca-ucalgary', 'University of Calgary', 'Calgary', 'Alberta', 'ucalgary.ca', 'U15 · Universities Canada'],
  ['uni-ca-dalhousie', 'Dalhousie University', 'Halifax', 'Nova Scotia', 'dal.ca', 'U15 · Universities Canada'],
  ['uni-ca-umanitoba', 'University of Manitoba', 'Winnipeg', 'Manitoba', 'umanitoba.ca', 'U15 · Universities Canada'],
  ['uni-ca-usask', 'University of Saskatchewan', 'Saskatoon', 'Saskatchewan', 'usask.ca', 'U15 · Universities Canada'],
  ['uni-ca-ulaval', 'Université Laval', 'Quebec City', 'Quebec', 'ulaval.ca', 'U15 · Universities Canada', 'French'],

  // British Columbia
  ['uni-ca-uvic', 'University of Victoria', 'Victoria', 'British Columbia', 'uvic.ca', 'Universities Canada · Public'],
  ['uni-ca-unbc', 'University of Northern British Columbia (UNBC)', 'Prince George', 'British Columbia', 'unbc.ca', 'Universities Canada · Public'],
  ['uni-ca-tru', 'Thompson Rivers University', 'Kamloops', 'British Columbia', 'tru.ca', 'Universities Canada · Public'],
  ['uni-ca-ufv', 'University of the Fraser Valley', 'Abbotsford', 'British Columbia', 'ufv.ca', 'Universities Canada · Public'],
  ['uni-ca-viu', 'Vancouver Island University', 'Nanaimo', 'British Columbia', 'viu.ca', 'Universities Canada · Public'],
  ['uni-ca-royalroads', 'Royal Roads University', 'Colwood', 'British Columbia', 'royalroads.ca', 'Universities Canada · Public'],
  ['uni-ca-ecuad', 'Emily Carr University of Art + Design', 'Vancouver', 'British Columbia', 'ecuad.ca', 'Universities Canada · Public'],

  // Alberta
  ['uni-ca-uleth', 'University of Lethbridge', 'Lethbridge', 'Alberta', 'ulethbridge.ca', 'Universities Canada · Public'],
  ['uni-ca-athabasca', 'Athabasca University', 'Athabasca', 'Alberta', 'athabascau.ca', 'Universities Canada · Public'],
  ['uni-ca-macewan', 'MacEwan University', 'Edmonton', 'Alberta', 'macewan.ca', 'Universities Canada · Public'],
  ['uni-ca-mtroyal', 'Mount Royal University', 'Calgary', 'Alberta', 'mtroyal.ca', 'Universities Canada · Public'],

  // Saskatchewan & Manitoba
  ['uni-ca-uregina', 'University of Regina', 'Regina', 'Saskatchewan', 'uregina.ca', 'Universities Canada · Public'],
  ['uni-ca-uwinnipeg', 'University of Winnipeg', 'Winnipeg', 'Manitoba', 'uwinnipeg.ca', 'Universities Canada · Public'],
  ['uni-ca-brandonu', 'Brandon University', 'Brandon', 'Manitoba', 'brandonu.ca', 'Universities Canada · Public'],
  ['uni-ca-ustboniface', 'Université de Saint-Boniface', 'Winnipeg', 'Manitoba', 'ustboniface.ca', 'Universities Canada · Public', 'French'],

  // Ontario
  ['uni-ca-carleton', 'Carleton University', 'Ottawa', 'Ontario', 'carleton.ca', 'Universities Canada · Public'],
  ['uni-ca-uoguelph', 'University of Guelph', 'Guelph', 'Ontario', 'uoguelph.ca', 'Universities Canada · Public'],
  ['uni-ca-yorku', 'York University', 'Toronto', 'Ontario', 'yorku.ca', 'Universities Canada · Public'],
  ['uni-ca-tmu', 'Toronto Metropolitan University (TMU)', 'Toronto', 'Ontario', 'torontomu.ca', 'Universities Canada · Public'],
  ['uni-ca-wlu', 'Wilfrid Laurier University', 'Waterloo', 'Ontario', 'wlu.ca', 'Universities Canada · Public'],
  ['uni-ca-brocku', 'Brock University', 'St. Catharines', 'Ontario', 'brocku.ca', 'Universities Canada · Public'],
  ['uni-ca-lakehead', 'Lakehead University', 'Thunder Bay', 'Ontario', 'lakeheadu.ca', 'Universities Canada · Public'],
  ['uni-ca-laurentian', 'Laurentian University', 'Sudbury', 'Ontario', 'laurentian.ca', 'Universities Canada · Public', 'Bilingual'],
  ['uni-ca-trentu', 'Trent University', 'Peterborough', 'Ontario', 'trentu.ca', 'Universities Canada · Public'],
  ['uni-ca-uwindsor', 'University of Windsor', 'Windsor', 'Ontario', 'uwindsor.ca', 'Universities Canada · Public'],
  ['uni-ca-ontariotech', 'Ontario Tech University', 'Oshawa', 'Ontario', 'ontariotechu.ca', 'Universities Canada · Public'],
  ['uni-ca-nipissing', 'Nipissing University', 'North Bay', 'Ontario', 'nipissingu.ca', 'Universities Canada · Public'],
  ['uni-ca-algoma', 'Algoma University', 'Sault Ste. Marie', 'Ontario', 'algomau.ca', 'Universities Canada · Public'],
  ['uni-ca-ocadu', 'OCAD University', 'Toronto', 'Ontario', 'ocadu.ca', 'Universities Canada · Public'],
  ['uni-ca-rmc', 'Royal Military College of Canada', 'Kingston', 'Ontario', 'rmc-cmr.ca', 'Federal Public University', 'Bilingual'],

  // Quebec
  ['uni-ca-concordia', 'Concordia University', 'Montreal', 'Quebec', 'concordia.ca', 'Universities Canada · Public'],
  ['uni-ca-usherbrooke', 'Université de Sherbrooke', 'Sherbrooke', 'Quebec', 'usherbrooke.ca', 'Universities Canada · Public', 'French'],
  ['uni-ca-bishops', "Bishop's University", 'Sherbrooke', 'Quebec', 'ubishops.ca', 'Universities Canada · Public'],
  ['uni-ca-ets', 'École de technologie supérieure (ÉTS)', 'Montreal', 'Quebec', 'etsmtl.ca', 'Université du Québec · Engineering', 'French'],
  ['uni-ca-polymtl', 'Polytechnique Montréal', 'Montreal', 'Quebec', 'polymtl.ca', 'Engineering University (UdeM affiliated)', 'French'],
  ['uni-ca-uqam', 'Université du Québec à Montréal (UQAM)', 'Montreal', 'Quebec', 'uqam.ca', 'Université du Québec · Public', 'French'],
  ['uni-ca-uqtr', 'Université du Québec à Trois-Rivières (UQTR)', 'Trois-Rivières', 'Quebec', 'uqtr.ca', 'Université du Québec · Public', 'French'],
  ['uni-ca-uqac', 'Université du Québec à Chicoutimi (UQAC)', 'Saguenay', 'Quebec', 'uqac.ca', 'Université du Québec · Public', 'French'],
  ['uni-ca-uqar', 'Université du Québec à Rimouski (UQAR)', 'Rimouski', 'Quebec', 'uqar.ca', 'Université du Québec · Public', 'French'],
  ['uni-ca-uqo', 'Université du Québec en Outaouais (UQO)', 'Gatineau', 'Quebec', 'uqo.ca', 'Université du Québec · Public', 'French'],
  ['uni-ca-uqat', 'Université du Québec en Abitibi-Témiscamingue (UQAT)', 'Rouyn-Noranda', 'Quebec', 'uqat.ca', 'Université du Québec · Public', 'French'],
  ['uni-ca-teluq', 'Université TÉLUQ', 'Quebec City', 'Quebec', 'teluq.ca', 'Université du Québec · Public', 'French'],
  ['uni-ca-hec', 'HEC Montréal', 'Montreal', 'Quebec', 'hec.ca', 'Business School (UdeM affiliated)', 'French'],

  // Atlantic Canada
  ['uni-ca-unb', 'University of New Brunswick', 'Fredericton', 'New Brunswick', 'unb.ca', 'Universities Canada · Public'],
  ['uni-ca-umoncton', 'Université de Moncton', 'Moncton', 'New Brunswick', 'umoncton.ca', 'Universities Canada · Public', 'French'],
  ['uni-ca-mta', 'Mount Allison University', 'Sackville', 'New Brunswick', 'mta.ca', 'Universities Canada · Public'],
  ['uni-ca-stu', 'St. Thomas University', 'Fredericton', 'New Brunswick', 'stu.ca', 'Universities Canada · Public'],
  ['uni-ca-upei', 'University of Prince Edward Island (UPEI)', 'Charlottetown', 'Prince Edward Island', 'upei.ca', 'Universities Canada · Public'],
  ['uni-ca-smu', "Saint Mary's University", 'Halifax', 'Nova Scotia', 'smu.ca', 'Universities Canada · Public'],
  ['uni-ca-stfx', 'St. Francis Xavier University', 'Antigonish', 'Nova Scotia', 'stfx.ca', 'Universities Canada · Public'],
  ['uni-ca-acadia', 'Acadia University', 'Wolfville', 'Nova Scotia', 'acadiau.ca', 'Universities Canada · Public'],
  ['uni-ca-cbu', 'Cape Breton University', 'Sydney', 'Nova Scotia', 'cbu.ca', 'Universities Canada · Public'],
  ['uni-ca-msvu', 'Mount Saint Vincent University', 'Halifax', 'Nova Scotia', 'msvu.ca', 'Universities Canada · Public'],
  ['uni-ca-usainteanne', 'Université Sainte-Anne', 'Church Point', 'Nova Scotia', 'usainteanne.ca', 'Universities Canada · Public', 'French'],
  ['uni-ca-nscad', 'NSCAD University', 'Halifax', 'Nova Scotia', 'nscad.ca', 'Universities Canada · Public'],
  ['uni-ca-ukings', "University of King's College", 'Halifax', 'Nova Scotia', 'ukings.ca', 'Universities Canada · Public'],
  ['uni-ca-mun', 'Memorial University of Newfoundland', "St. John's", 'Newfoundland and Labrador', 'mun.ca', 'Universities Canada · Public'],

  // Territories
  ['uni-ca-yukonu', 'Yukon University', 'Whitehorse', 'Yukon', 'yukonu.ca', 'Public University'],

  // All 13 Polytechnics Canada Member Institutions
  ['uni-ca-algonquin', 'Algonquin College', 'Ottawa', 'Ontario', 'algonquincollege.com', 'Polytechnics Canada'],
  ['uni-ca-bcit', 'British Columbia Institute of Technology (BCIT)', 'Burnaby', 'British Columbia', 'bcit.ca', 'Polytechnics Canada'],
  ['uni-ca-conestoga', 'Conestoga College', 'Kitchener', 'Ontario', 'conestogac.on.ca', 'Polytechnics Canada'],
  ['uni-ca-fanshawe', 'Fanshawe College', 'London', 'Ontario', 'fanshawec.ca', 'Polytechnics Canada'],
  ['uni-ca-georgebrown', 'George Brown College', 'Toronto', 'Ontario', 'georgebrown.ca', 'Polytechnics Canada'],
  ['uni-ca-humber', 'Humber Polytechnic', 'Toronto', 'Ontario', 'humber.ca', 'Polytechnics Canada'],
  ['uni-ca-kpu', 'Kwantlen Polytechnic University (KPU)', 'Surrey', 'British Columbia', 'kpu.ca', 'Polytechnics Canada'],
  ['uni-ca-nait', 'Northern Alberta Institute of Technology (NAIT)', 'Edmonton', 'Alberta', 'nait.ca', 'Polytechnics Canada'],
  ['uni-ca-rrc', 'Red River College Polytechnic (RRC Polytech)', 'Winnipeg', 'Manitoba', 'rrc.ca', 'Polytechnics Canada'],
  ['uni-ca-saskpolytech', 'Saskatchewan Polytechnic', 'Saskatoon', 'Saskatchewan', 'saskpolytech.ca', 'Polytechnics Canada'],
  ['uni-ca-seneca', 'Seneca Polytechnic', 'Toronto', 'Ontario', 'senecapolytechnic.ca', 'Polytechnics Canada'],
  ['uni-ca-sheridan', 'Sheridan College', 'Oakville', 'Ontario', 'sheridancollege.ca', 'Polytechnics Canada'],
  ['uni-ca-sait', 'Southern Alberta Institute of Technology (SAIT)', 'Calgary', 'Alberta', 'sait.ca', 'Polytechnics Canada'],
];

export const CANADA_DIRECTORY_ADDITIONS: UniversityProfile[] = ROWS.map(
  ([id, name, city, region, officialDomain, networkLabel, teachingLanguage]) =>
    buildDirectoryEntry({
      id,
      name,
      country: 'Canada',
      specificCountry: 'Canada',
      city,
      region,
      institutionType: 'Public',
      officialDomain,
      networkLabel,
      teachingLanguage: teachingLanguage ?? 'English',
      nationalPortalName: CA_PORTAL_NAME,
      nationalPortalUrl: CA_PORTAL_URL,
      sourceName: CA_SOURCE_NAME,
      sourceUrl: CA_SOURCE_URL,
    })
);
