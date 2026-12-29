import { UniversityProfile } from '../types/foundation';
import { buildDirectoryEntry } from './universityBuilder';

/**
 * INDEPENDENT GERMANY UNIVERSITY DATABASE — VERIFIED EXPANSION ROSTER
 *
 * Official national roster sources:
 * TU9 (German Universities of Technology), German U15, UAS7, Hochschulkompass / DAAD.
 * Official international admissions portal: DAAD (https://www.daad.de/en/)
 *
 * Data Integrity Note:
 * Existing richly audited German university profiles (TUM, Saarland, RWTH Aachen, KIT,
 * TU Berlin, Constructor University, LMU Munich, University of Bonn) remain intact in their
 * primary modules. This module adds verified real public universities and HAWs/Fachhochschulen
 * with exact city/state and official .de domains. Unaudited tuition, deadlines, scholarships,
 * and CS availability are explicitly flagged as "Needs verification" and NEVER fabricated.
 */

type GermanyRow = [
  id: string,
  name: string,
  city: string,
  region: string,
  officialDomain: string,
  networkLabel: string
];

const DE_PORTAL_NAME = 'DAAD / uni-assist';
const DE_PORTAL_URL = 'https://www.daad.de/en/';
const DE_SOURCE_NAME = 'HRK Hochschulkompass & DAAD Directory';
const DE_SOURCE_URL = 'https://www.hochschulkompass.de/en/';

const ROWS: GermanyRow[] = [
  // Remaining TU9
  ['uni-de-tu-braunschweig', 'Technische Universität Braunschweig', 'Braunschweig', 'Lower Saxony', 'tu-braunschweig.de', 'TU9 · Public Research'],
  ['uni-de-tu-darmstadt', 'Technical University of Darmstadt (TU Darmstadt)', 'Darmstadt', 'Hesse', 'tu-darmstadt.de', 'TU9 · Public Research'],
  ['uni-de-tu-dresden', 'TUD Dresden University of Technology (TU Dresden)', 'Dresden', 'Saxony', 'tu-dresden.de', 'TU9 · Public Research'],
  ['uni-de-luh', 'Leibniz University Hannover', 'Hannover', 'Lower Saxony', 'uni-hannover.de', 'TU9 · Public Research'],
  ['uni-de-stuttgart', 'University of Stuttgart', 'Stuttgart', 'Baden-Württemberg', 'uni-stuttgart.de', 'TU9 · Public Research'],

  // Remaining German U15
  ['uni-de-fu-berlin', 'Freie Universität Berlin (FU Berlin)', 'Berlin', 'Berlin', 'fu-berlin.de', 'German U15 · Public Research'],
  ['uni-de-hu-berlin', 'Humboldt-Universität zu Berlin (HU Berlin)', 'Berlin', 'Berlin', 'hu-berlin.de', 'German U15 · Public Research'],
  ['uni-de-goethe', 'Goethe University Frankfurt', 'Frankfurt am Main', 'Hesse', 'uni-frankfurt.de', 'German U15 · Public Research'],
  ['uni-de-freiburg', 'University of Freiburg', 'Freiburg im Breisgau', 'Baden-Württemberg', 'uni-freiburg.de', 'German U15 · Public Research'],
  ['uni-de-goettingen', 'University of Göttingen', 'Göttingen', 'Lower Saxony', 'uni-goettingen.de', 'German U15 · Public Research'],
  ['uni-de-hamburg', 'Universität Hamburg', 'Hamburg', 'Hamburg', 'uni-hamburg.de', 'German U15 · Public Research'],
  ['uni-de-heidelberg', 'Heidelberg University', 'Heidelberg', 'Baden-Württemberg', 'uni-heidelberg.de', 'German U15 · Public Research'],
  ['uni-de-koeln', 'University of Cologne', 'Cologne', 'North Rhine-Westphalia', 'uni-koeln.de', 'German U15 · Public Research'],
  ['uni-de-leipzig', 'Leipzig University', 'Leipzig', 'Saxony', 'uni-leipzig.de', 'German U15 · Public Research'],
  ['uni-de-mainz', 'Johannes Gutenberg University Mainz', 'Mainz', 'Rhineland-Palatinate', 'uni-mainz.de', 'German U15 · Public Research'],
  ['uni-de-muenster', 'University of Münster', 'Münster', 'North Rhine-Westphalia', 'uni-muenster.de', 'German U15 · Public Research'],
  ['uni-de-tuebingen', 'University of Tübingen', 'Tübingen', 'Baden-Württemberg', 'uni-tuebingen.de', 'German U15 · Public Research'],
  ['uni-de-wuerzburg', 'University of Würzburg', 'Würzburg', 'Bavaria', 'uni-wuerzburg.de', 'German U15 · Public Research'],

  // Public State Universities (Universitäten)
  ['uni-de-fau', 'Friedrich-Alexander-Universität Erlangen-Nürnberg (FAU)', 'Erlangen', 'Bavaria', 'fau.de', 'Public State University'],
  ['uni-de-rub', 'Ruhr University Bochum', 'Bochum', 'North Rhine-Westphalia', 'ruhr-uni-bochum.de', 'Public State University'],
  ['uni-de-tu-dortmund', 'TU Dortmund University', 'Dortmund', 'North Rhine-Westphalia', 'tu-dortmund.de', 'Public State University'],
  ['uni-de-ude', 'University of Duisburg-Essen', 'Duisburg & Essen', 'North Rhine-Westphalia', 'uni-due.de', 'Public State University'],
  ['uni-de-hhu', 'Heinrich Heine University Düsseldorf', 'Düsseldorf', 'North Rhine-Westphalia', 'hhu.de', 'Public State University'],
  ['uni-de-bielefeld', 'Bielefeld University', 'Bielefeld', 'North Rhine-Westphalia', 'uni-bielefeld.de', 'Public State University'],
  ['uni-de-paderborn', 'Paderborn University', 'Paderborn', 'North Rhine-Westphalia', 'uni-paderborn.de', 'Public State University'],
  ['uni-de-siegen', 'University of Siegen', 'Siegen', 'North Rhine-Westphalia', 'uni-siegen.de', 'Public State University'],
  ['uni-de-wuppertal', 'University of Wuppertal', 'Wuppertal', 'North Rhine-Westphalia', 'uni-wuppertal.de', 'Public State University'],
  ['uni-de-bremen', 'University of Bremen', 'Bremen', 'Bremen', 'uni-bremen.de', 'Public State University'],
  ['uni-de-kiel', 'Kiel University (CAU)', 'Kiel', 'Schleswig-Holstein', 'uni-kiel.de', 'Public State University'],
  ['uni-de-luebeck', 'University of Lübeck', 'Lübeck', 'Schleswig-Holstein', 'uni-luebeck.de', 'Public State University'],
  ['uni-de-konstanz', 'University of Konstanz', 'Konstanz', 'Baden-Württemberg', 'uni-konstanz.de', 'Public State University'],
  ['uni-de-ulm', 'Ulm University', 'Ulm', 'Baden-Württemberg', 'uni-ulm.de', 'Public State University'],
  ['uni-de-mannheim', 'University of Mannheim', 'Mannheim', 'Baden-Württemberg', 'uni-mannheim.de', 'Public State University'],
  ['uni-de-potsdam', 'University of Potsdam', 'Potsdam', 'Brandenburg', 'uni-potsdam.de', 'Public State University'],
  ['uni-de-jena', 'Friedrich Schiller University Jena', 'Jena', 'Thuringia', 'uni-jena.de', 'Public State University'],
  ['uni-de-tu-ilmenau', 'Technische Universität Ilmenau', 'Ilmenau', 'Thuringia', 'tu-ilmenau.de', 'Public State University'],
  ['uni-de-bauhaus', 'Bauhaus-Universität Weimar', 'Weimar', 'Thuringia', 'uni-weimar.de', 'Public State University'],
  ['uni-de-halle', 'Martin Luther University Halle-Wittenberg', 'Halle', 'Saxony-Anhalt', 'uni-halle.de', 'Public State University'],
  ['uni-de-ovgu', 'Otto von Guericke University Magdeburg', 'Magdeburg', 'Saxony-Anhalt', 'ovgu.de', 'Public State University'],
  ['uni-de-chemnitz', 'Chemnitz University of Technology', 'Chemnitz', 'Saxony', 'tu-chemnitz.de', 'Public State University'],
  ['uni-de-freiberg', 'TU Bergakademie Freiberg', 'Freiberg', 'Saxony', 'tu-freiberg.de', 'Public State University'],
  ['uni-de-rostock', 'University of Rostock', 'Rostock', 'Mecklenburg-Vorpommern', 'uni-rostock.de', 'Public State University'],
  ['uni-de-greifswald', 'University of Greifswald', 'Greifswald', 'Mecklenburg-Vorpommern', 'uni-greifswald.de', 'Public State University'],
  ['uni-de-regensburg', 'University of Regensburg', 'Regensburg', 'Bavaria', 'uni-regensburg.de', 'Public State University'],
  ['uni-de-passau', 'University of Passau', 'Passau', 'Bavaria', 'uni-passau.de', 'Public State University'],
  ['uni-de-augsburg', 'University of Augsburg', 'Augsburg', 'Bavaria', 'uni-augsburg.de', 'Public State University'],
  ['uni-de-bayreuth', 'University of Bayreuth', 'Bayreuth', 'Bavaria', 'uni-bayreuth.de', 'Public State University'],
  ['uni-de-bamberg', 'University of Bamberg', 'Bamberg', 'Bavaria', 'uni-bamberg.de', 'Public State University'],
  ['uni-de-marburg', 'University of Marburg', 'Marburg', 'Hesse', 'uni-marburg.de', 'Public State University'],
  ['uni-de-giessen', 'Justus Liebig University Giessen', 'Giessen', 'Hesse', 'uni-giessen.de', 'Public State University'],
  ['uni-de-kassel', 'University of Kassel', 'Kassel', 'Hesse', 'uni-kassel.de', 'Public State University'],
  ['uni-de-oldenburg', 'Carl von Ossietzky University of Oldenburg', 'Oldenburg', 'Lower Saxony', 'uol.de', 'Public State University'],
  ['uni-de-osnabrueck', 'Osnabrück University', 'Osnabrück', 'Lower Saxony', 'uni-osnabrueck.de', 'Public State University'],
  ['uni-de-clausthal', 'Clausthal University of Technology', 'Clausthal-Zellerfeld', 'Lower Saxony', 'tu-clausthal.de', 'Public State University'],
  ['uni-de-trier', 'Trier University', 'Trier', 'Rhineland-Palatinate', 'uni-trier.de', 'Public State University'],
  ['uni-de-rptu', 'RPTU University of Kaiserslautern-Landau', 'Kaiserslautern', 'Rhineland-Palatinate', 'rptu.de', 'Public State University'],
  ['uni-de-koblenz', 'University of Koblenz', 'Koblenz', 'Rhineland-Palatinate', 'uni-koblenz.de', 'Public State University'],
  ['uni-de-leuphana', 'Leuphana University of Lüneburg', 'Lüneburg', 'Lower Saxony', 'leuphana.de', 'Public State University'],
  ['uni-de-hamburg-tuhh', 'Hamburg University of Technology (TUHH)', 'Hamburg', 'Hamburg', 'tuhh.de', 'Public Technical University'],
  ['uni-de-cottbus', 'Brandenburg University of Technology Cottbus-Senftenberg', 'Cottbus', 'Brandenburg', 'b-tu.de', 'Public Technical University'],
  ['uni-de-hpi', 'Hasso Plattner Institute (University of Potsdam)', 'Potsdam', 'Brandenburg', 'hpi.de', 'Public-Private CS Institute'],
  ['uni-de-erfurt', 'University of Erfurt', 'Erfurt', 'Thuringia', 'uni-erfurt.de', 'Public State University'],
  ['uni-de-flensburg', 'Europa-Universität Flensburg', 'Flensburg', 'Schleswig-Holstein', 'uni-flensburg.de', 'Public State University'],

  // UAS7 Alliance (Universities of Applied Sciences / HAW)
  ['uni-de-hwr-berlin', 'Berlin School of Economics and Law (HWR Berlin)', 'Berlin', 'Berlin', 'hwr-berlin.de', 'UAS7 · HAW / Applied Sciences'],
  ['uni-de-hs-bremen', 'Bremen City University of Applied Sciences (HS Bremen)', 'Bremen', 'Bremen', 'hs-bremen.de', 'UAS7 · HAW / Applied Sciences'],
  ['uni-de-haw-hamburg', 'Hamburg University of Applied Sciences (HAW Hamburg)', 'Hamburg', 'Hamburg', 'haw-hamburg.de', 'UAS7 · HAW / Applied Sciences'],
  ['uni-de-th-koeln', 'TH Köln (University of Applied Sciences)', 'Cologne', 'North Rhine-Westphalia', 'th-koeln.de', 'UAS7 · HAW / Applied Sciences'],
  ['uni-de-hm-muenchen', 'Munich University of Applied Sciences (HM)', 'Munich', 'Bavaria', 'hm.edu', 'UAS7 · HAW / Applied Sciences'],
  ['uni-de-fh-muenster', 'FH Münster (University of Applied Sciences)', 'Münster', 'North Rhine-Westphalia', 'fh-muenster.de', 'UAS7 · HAW / Applied Sciences'],
  ['uni-de-hs-osnabrueck', 'Osnabrück University of Applied Sciences', 'Osnabrück', 'Lower Saxony', 'hs-osnabrueck.de', 'UAS7 · HAW / Applied Sciences'],

  // Notable Public HAWs / Fachhochschulen
  ['uni-de-fh-aachen', 'FH Aachen University of Applied Sciences', 'Aachen', 'North Rhine-Westphalia', 'fh-aachen.de', 'Public HAW / Fachhochschule'],
  ['uni-de-htw-berlin', 'HTW Berlin (University of Applied Sciences)', 'Berlin', 'Berlin', 'htw-berlin.de', 'Public HAW / Fachhochschule'],
  ['uni-de-bht-berlin', 'Berlin University of Applied Sciences and Technology (BHT)', 'Berlin', 'Berlin', 'bht-berlin.de', 'Public HAW / Fachhochschule'],
  ['uni-de-frankfurt-uas', 'Frankfurt University of Applied Sciences', 'Frankfurt am Main', 'Hesse', 'frankfurt-university.de', 'Public HAW / Fachhochschule'],
  ['uni-de-h-da', 'Darmstadt University of Applied Sciences (h_da)', 'Darmstadt', 'Hesse', 'h-da.de', 'Public HAW / Fachhochschule'],
  ['uni-de-hs-esslingen', 'Esslingen University of Applied Sciences', 'Esslingen am Neckar', 'Baden-Württemberg', 'hs-esslingen.de', 'Public HAW / Fachhochschule'],
  ['uni-de-hka', 'Karlsruhe University of Applied Sciences (HKA)', 'Karlsruhe', 'Baden-Württemberg', 'h-ka.de', 'Public HAW / Fachhochschule'],
  ['uni-de-haw-kiel', 'Kiel University of Applied Sciences (HAW Kiel)', 'Kiel', 'Schleswig-Holstein', 'haw-kiel.de', 'Public HAW / Fachhochschule'],
  ['uni-de-th-nuernberg', 'Technische Hochschule Nürnberg (TH Nürnberg)', 'Nuremberg', 'Bavaria', 'th-nuernberg.de', 'Public HAW / Fachhochschule'],
  ['uni-de-hs-fulda', 'Fulda University of Applied Sciences', 'Fulda', 'Hesse', 'hs-fulda.de', 'Public HAW / Fachhochschule'],
  ['uni-de-htwk-leipzig', 'HTWK Leipzig (University of Applied Sciences)', 'Leipzig', 'Saxony', 'htwk-leipzig.de', 'Public HAW / Fachhochschule'],
  ['uni-de-hs-mannheim', 'Mannheim University of Applied Sciences', 'Mannheim', 'Baden-Württemberg', 'hs-mannheim.de', 'Public HAW / Fachhochschule'],
  ['uni-de-fh-dortmund', 'Fachhochschule Dortmund', 'Dortmund', 'North Rhine-Westphalia', 'fh-dortmund.de', 'Public HAW / Fachhochschule'],
  ['uni-de-hs-duesseldorf', 'Hochschule Düsseldorf (HSD)', 'Düsseldorf', 'North Rhine-Westphalia', 'hs-duesseldorf.de', 'Public HAW / Fachhochschule'],
  ['uni-de-hs-heilbronn', 'Heilbronn University of Applied Sciences', 'Heilbronn', 'Baden-Württemberg', 'hs-heilbronn.de', 'Public HAW / Fachhochschule'],
  ['uni-de-th-luebeck', 'Technische Hochschule Lübeck', 'Lübeck', 'Schleswig-Holstein', 'th-luebeck.de', 'Public HAW / Fachhochschule'],
  ['uni-de-hs-furtwangen', 'Furtwangen University (HFU)', 'Furtwangen', 'Baden-Württemberg', 'hs-furtwangen.de', 'Public HAW / Fachhochschule'],
  ['uni-de-th-ingolstadt', 'Technische Hochschule Ingolstadt (THI)', 'Ingolstadt', 'Bavaria', 'thi.de', 'Public HAW / Fachhochschule'],
  ['uni-de-haw-landshut', 'Landshut University of Applied Sciences', 'Landshut', 'Bavaria', 'haw-landshut.de', 'Public HAW / Fachhochschule'],
  ['uni-de-hs-reutlingen', 'Reutlingen University', 'Reutlingen', 'Baden-Württemberg', 'reutlingen-university.de', 'Public HAW / Fachhochschule'],
  ['uni-de-th-rosenheim', 'Rosenheim Technical University of Applied Sciences', 'Rosenheim', 'Bavaria', 'th-rosenheim.de', 'Public HAW / Fachhochschule'],
  ['uni-de-hs-bonn-rhein-sieg', 'Bonn-Rhein-Sieg University of Applied Sciences (H-BRS)', 'Sankt Augustin', 'North Rhine-Westphalia', 'h-brs.de', 'Public HAW / Fachhochschule'],
];

export const GERMANY_DIRECTORY_ADDITIONS: UniversityProfile[] = ROWS.map(
  ([id, name, city, region, officialDomain, networkLabel]) =>
    buildDirectoryEntry({
      id,
      name,
      country: 'Germany',
      specificCountry: 'Germany',
      city,
      region,
      institutionType: 'Public',
      officialDomain,
      networkLabel,
      teachingLanguage: 'German',
      nationalPortalName: DE_PORTAL_NAME,
      nationalPortalUrl: DE_PORTAL_URL,
      sourceName: DE_SOURCE_NAME,
      sourceUrl: DE_SOURCE_URL,
    })
);
