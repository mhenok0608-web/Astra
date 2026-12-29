import { UniversityProfile } from '../types/foundation';
import { buildDirectoryEntry } from './universityBuilder';

/**
 * INDEPENDENT CHINA UNIVERSITY DATABASE — VERIFIED EXPANSION ROSTER
 *
 * Official national roster source:
 * Ministry of Education of the People's Republic of China — Double First-Class Initiative
 * (Project 985 & Project 211 successor list, plus recognized joint/research universities).
 * Official international admissions portal: Study in China (https://www.campuschina.org)
 *
 * Data Integrity Note:
 * Existing richly audited Chinese university profiles (Tsinghua, PKU, ZJU, SJTU, Fudan, USTC,
 * Nanjing, Wuhan, XJTLU) remain intact in their primary modules. This module adds verified real
 * institutions with exact city/province and official .edu.cn domains. Unaudited tuition,
 * deadlines, scholarships, SAT/acceptance metrics, and undergraduate CS availability are
 * explicitly flagged as "Needs verification" and NEVER fabricated.
 */

type ChinaRow = [
  id: string,
  name: string,
  city: string,
  region: string,
  officialDomain: string,
  networkLabel: string,
  institutionType?: 'Public' | 'Private'
];

const CHINA_PORTAL_NAME = 'Study in China (CSC)';
const CHINA_PORTAL_URL = 'https://www.campuschina.org';
const CHINA_SOURCE_NAME = 'MOE China Double First-Class Roster';
const CHINA_SOURCE_URL = 'https://www.moe.gov.cn';

const ROWS: ChinaRow[] = [
  // Beijing
  ['uni-cn-ruc', 'Renmin University of China', 'Beijing', 'Beijing', 'ruc.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-buaa', 'Beihang University (BUAA)', 'Beijing', 'Beijing', 'buaa.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-bit', 'Beijing Institute of Technology', 'Beijing', 'Beijing', 'bit.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-cau', 'China Agricultural University', 'Beijing', 'Beijing', 'cau.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-bnu', 'Beijing Normal University', 'Beijing', 'Beijing', 'bnu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-muc', 'Minzu University of China', 'Beijing', 'Beijing', 'muc.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-bjtu', 'Beijing Jiaotong University', 'Beijing', 'Beijing', 'bjtu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-bjut', 'Beijing University of Technology', 'Beijing', 'Beijing', 'bjut.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-ustb', 'University of Science and Technology Beijing', 'Beijing', 'Beijing', 'ustb.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-buct', 'Beijing University of Chemical Technology', 'Beijing', 'Beijing', 'buct.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-bupt', 'Beijing University of Posts and Telecommunications', 'Beijing', 'Beijing', 'bupt.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-bjfu', 'Beijing Forestry University', 'Beijing', 'Beijing', 'bjfu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-bucm', 'Beijing University of Chinese Medicine', 'Beijing', 'Beijing', 'bucm.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-cnu', 'Capital Normal University', 'Beijing', 'Beijing', 'cnu.edu.cn', 'Double First-Class'],
  ['uni-cn-bfsu', 'Beijing Foreign Studies University', 'Beijing', 'Beijing', 'bfsu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-cuc', 'Communication University of China', 'Beijing', 'Beijing', 'cuc.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-cufe', 'Central University of Finance and Economics', 'Beijing', 'Beijing', 'cufe.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-uibe', 'University of International Business and Economics', 'Beijing', 'Beijing', 'uibe.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-cfau', 'China Foreign Affairs University', 'Beijing', 'Beijing', 'cfau.edu.cn', 'Double First-Class'],
  ['uni-cn-bsu', 'Beijing Sport University', 'Beijing', 'Beijing', 'bsu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-cupl', 'China University of Political Science and Law', 'Beijing', 'Beijing', 'cupl.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-ncepu', 'North China Electric Power University', 'Beijing', 'Beijing', 'ncepu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-cumtb', 'China University of Mining and Technology (Beijing)', 'Beijing', 'Beijing', 'cumtb.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-cugb', 'China University of Geosciences (Beijing)', 'Beijing', 'Beijing', 'cugb.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-ucas', 'University of Chinese Academy of Sciences', 'Beijing', 'Beijing', 'ucas.ac.cn', 'CAS National Research University'],
  ['uni-cn-pumc', 'Peking Union Medical College', 'Beijing', 'Beijing', 'pumc.edu.cn', 'Double First-Class'],
  ['uni-cn-cupb', 'China University of Petroleum (Beijing)', 'Beijing', 'Beijing', 'cup.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-cafa', 'Central Academy of Fine Arts', 'Beijing', 'Beijing', 'cafa.edu.cn', 'Double First-Class'],
  ['uni-cn-bistu', 'Beijing Information Science and Technology University', 'Beijing', 'Beijing', 'bistu.edu.cn', 'Public Municipal University'],
  ['uni-cn-blcu', 'Beijing Language and Culture University', 'Beijing', 'Beijing', 'blcu.edu.cn', 'Public MOE University'],

  // Shanghai
  ['uni-cn-tongji', 'Tongji University', 'Shanghai', 'Shanghai', 'tongji.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-ecnu', 'East China Normal University', 'Shanghai', 'Shanghai', 'ecnu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-ecust', 'East China University of Science and Technology', 'Shanghai', 'Shanghai', 'ecust.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-dhu', 'Donghua University', 'Shanghai', 'Shanghai', 'dhu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-shu', 'Shanghai University', 'Shanghai', 'Shanghai', 'shu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-shanghaitech', 'ShanghaiTech University', 'Shanghai', 'Shanghai', 'shanghaitech.edu.cn', 'Double First-Class'],
  ['uni-cn-shufe', 'Shanghai University of Finance and Economics', 'Shanghai', 'Shanghai', 'shufe.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-shisu', 'Shanghai International Studies University', 'Shanghai', 'Shanghai', 'shisu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-shou', 'Shanghai Ocean University', 'Shanghai', 'Shanghai', 'shou.edu.cn', 'Double First-Class'],
  ['uni-cn-shutcm', 'Shanghai University of Traditional Chinese Medicine', 'Shanghai', 'Shanghai', 'shutcm.edu.cn', 'Double First-Class'],
  ['uni-cn-ecupl', 'East China University of Political Science and Law', 'Shanghai', 'Shanghai', 'ecupl.edu.cn', 'Public Municipal University'],
  ['uni-cn-usst', 'University of Shanghai for Science and Technology', 'Shanghai', 'Shanghai', 'usst.edu.cn', 'Public Municipal University'],
  ['uni-cn-nyush', 'NYU Shanghai', 'Shanghai', 'Shanghai', 'shanghai.nyu.edu', 'Sino-US Joint University', 'Private'],
  ['uni-cn-sues', 'Shanghai University of Engineering Science', 'Shanghai', 'Shanghai', 'sues.edu.cn', 'Public Municipal University'],

  // Jiangsu
  ['uni-cn-seu', 'Southeast University', 'Nanjing', 'Jiangsu', 'seu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-nuaa', 'Nanjing University of Aeronautics and Astronautics', 'Nanjing', 'Jiangsu', 'nuaa.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-njust', 'Nanjing University of Science and Technology', 'Nanjing', 'Jiangsu', 'njust.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-cumt', 'China University of Mining and Technology', 'Xuzhou', 'Jiangsu', 'cumt.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-hhu', 'Hohai University', 'Nanjing', 'Jiangsu', 'hhu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-jiangnan', 'Jiangnan University', 'Wuxi', 'Jiangsu', 'jiangnan.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-njau', 'Nanjing Agricultural University', 'Nanjing', 'Jiangsu', 'njau.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-cpu', 'China Pharmaceutical University', 'Nanjing', 'Jiangsu', 'cpu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-njnu', 'Nanjing Normal University', 'Nanjing', 'Jiangsu', 'njnu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-suda', 'Soochow University', 'Suzhou', 'Jiangsu', 'suda.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-ujs', 'Jiangsu University', 'Zhenjiang', 'Jiangsu', 'ujs.edu.cn', 'Public Provincial University'],
  ['uni-cn-nuist', 'Nanjing University of Information Science and Technology', 'Nanjing', 'Jiangsu', 'nuist.edu.cn', 'Double First-Class'],
  ['uni-cn-njfu', 'Nanjing Forestry University', 'Nanjing', 'Jiangsu', 'njfu.edu.cn', 'Double First-Class'],
  ['uni-cn-njucm', 'Nanjing University of Chinese Medicine', 'Nanjing', 'Jiangsu', 'njucm.edu.cn', 'Double First-Class'],
  ['uni-cn-njmu', 'Nanjing Medical University', 'Nanjing', 'Jiangsu', 'njmu.edu.cn', 'Double First-Class'],
  ['uni-cn-dku', 'Duke Kunshan University', 'Kunshan', 'Jiangsu', 'dukekunshan.edu.cn', 'Sino-US Joint University', 'Private'],

  // Shaanxi
  ['uni-cn-xjtu', "Xi'an Jiaotong University", "Xi'an", 'Shaanxi', 'xjtu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-nwpu', 'Northwestern Polytechnical University', "Xi'an", 'Shaanxi', 'nwpu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-nwafu', 'Northwest A&F University', 'Yangling', 'Shaanxi', 'nwafu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-xidian', 'Xidian University', "Xi'an", 'Shaanxi', 'xidian.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-chd', "Chang'an University", "Xi'an", 'Shaanxi', 'chd.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-snnu', 'Shaanxi Normal University', "Xi'an", 'Shaanxi', 'snnu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-nwu', 'Northwest University', "Xi'an", 'Shaanxi', 'nwu.edu.cn', 'Project 211 · Double First-Class'],

  // Hubei
  ['uni-cn-hust', 'Huazhong University of Science and Technology', 'Wuhan', 'Hubei', 'hust.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-cug', 'China University of Geosciences (Wuhan)', 'Wuhan', 'Hubei', 'cug.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-whut', 'Wuhan University of Technology', 'Wuhan', 'Hubei', 'whut.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-hzau', 'Huazhong Agricultural University', 'Wuhan', 'Hubei', 'hzau.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-ccnu', 'Central China Normal University', 'Wuhan', 'Hubei', 'ccnu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-zuel', 'Zhongnan University of Economics and Law', 'Wuhan', 'Hubei', 'zuel.edu.cn', 'Project 211 · Double First-Class'],

  // Guangdong
  ['uni-cn-sysu', 'Sun Yat-sen University', 'Guangzhou', 'Guangdong', 'sysu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-scut', 'South China University of Technology', 'Guangzhou', 'Guangdong', 'scut.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-jnu', 'Jinan University', 'Guangzhou', 'Guangdong', 'jnu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-scnu', 'South China Normal University', 'Guangzhou', 'Guangdong', 'scnu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-sustech', 'Southern University of Science and Technology', 'Shenzhen', 'Guangdong', 'sustech.edu.cn', 'Double First-Class'],
  ['uni-cn-szu', 'Shenzhen University', 'Shenzhen', 'Guangdong', 'szu.edu.cn', 'Public Municipal University'],
  ['uni-cn-scau', 'South China Agricultural University', 'Guangzhou', 'Guangdong', 'scau.edu.cn', 'Double First-Class'],
  ['uni-cn-gzucm', 'Guangzhou University of Chinese Medicine', 'Guangzhou', 'Guangdong', 'gzucm.edu.cn', 'Double First-Class'],
  ['uni-cn-cuhksz', 'The Chinese University of Hong Kong, Shenzhen', 'Shenzhen', 'Guangdong', 'cuhk.edu.cn', 'Sino-HK Cooperative University'],
  ['uni-cn-gtiit', 'Guangdong Technion – Israel Institute of Technology', 'Shantou', 'Guangdong', 'gtiit.edu.cn', 'Sino-Israel Joint University'],

  // Zhejiang
  ['uni-cn-nbu', 'Ningbo University', 'Ningbo', 'Zhejiang', 'nbu.edu.cn', 'Double First-Class'],
  ['uni-cn-caa', 'China Academy of Art', 'Hangzhou', 'Zhejiang', 'caa.edu.cn', 'Double First-Class'],
  ['uni-cn-unnc', 'University of Nottingham Ningbo China', 'Ningbo', 'Zhejiang', 'nottingham.edu.cn', 'Sino-UK Joint University', 'Private'],
  ['uni-cn-zjut', 'Zhejiang University of Technology', 'Hangzhou', 'Zhejiang', 'zjut.edu.cn', 'Public Provincial University'],
  ['uni-cn-hdu', 'Hangzhou Dianzi University', 'Hangzhou', 'Zhejiang', 'hdu.edu.cn', 'Public Provincial University'],
  ['uni-cn-wku', 'Wenzhou-Kean University', 'Wenzhou', 'Zhejiang', 'wku.edu.cn', 'Sino-US Joint University'],

  // Shandong
  ['uni-cn-sdu', 'Shandong University', 'Jinan', 'Shandong', 'sdu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-ouc', 'Ocean University of China', 'Qingdao', 'Shandong', 'ouc.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-upc', 'China University of Petroleum (East China)', 'Qingdao', 'Shandong', 'upc.edu.cn', 'Project 211 · Double First-Class'],

  // Sichuan
  ['uni-cn-scu', 'Sichuan University', 'Chengdu', 'Sichuan', 'scu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-uestc', 'University of Electronic Science and Technology of China', 'Chengdu', 'Sichuan', 'uestc.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-swjtu', 'Southwest Jiaotong University', 'Chengdu', 'Sichuan', 'swjtu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-swpu', 'Southwest Petroleum University', 'Chengdu', 'Sichuan', 'swpu.edu.cn', 'Double First-Class'],
  ['uni-cn-cdut', 'Chengdu University of Technology', 'Chengdu', 'Sichuan', 'cdut.edu.cn', 'Double First-Class'],
  ['uni-cn-sicau', 'Sichuan Agricultural University', "Ya'an", 'Sichuan', 'sicau.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-swun', 'Southwest Minzu University', 'Chengdu', 'Sichuan', 'swun.edu.cn', 'Public National University'],
  ['uni-cn-swufe', 'Southwestern University of Finance and Economics', 'Chengdu', 'Sichuan', 'swufe.edu.cn', 'Project 211 · Double First-Class'],

  // Tianjin
  ['uni-cn-nankai', 'Nankai University', 'Tianjin', 'Tianjin', 'nankai.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-tju', 'Tianjin University', 'Tianjin', 'Tianjin', 'tju.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-tmu', 'Tianjin Medical University', 'Tianjin', 'Tianjin', 'tmu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-hebut', 'Hebei University of Technology', 'Tianjin', 'Tianjin', 'hebut.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-tiangong', 'Tiangong University', 'Tianjin', 'Tianjin', 'tiangong.edu.cn', 'Double First-Class'],

  // Chongqing
  ['uni-cn-cqu', 'Chongqing University', 'Chongqing', 'Chongqing', 'cqu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-swu', 'Southwest University', 'Chongqing', 'Chongqing', 'swu.edu.cn', 'Project 211 · Double First-Class'],

  // Liaoning
  ['uni-cn-dlut', 'Dalian University of Technology', 'Dalian', 'Liaoning', 'dlut.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-neu', 'Northeastern University', 'Shenyang', 'Liaoning', 'neu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-dlmu', 'Dalian Maritime University', 'Dalian', 'Liaoning', 'dlmu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-lnu', 'Liaoning University', 'Shenyang', 'Liaoning', 'lnu.edu.cn', 'Project 211 · Double First-Class'],

  // Heilongjiang & Jilin
  ['uni-cn-hit', 'Harbin Institute of Technology', 'Harbin', 'Heilongjiang', 'hit.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-hrbeu', 'Harbin Engineering University', 'Harbin', 'Heilongjiang', 'hrbeu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-nefu', 'Northeast Forestry University', 'Harbin', 'Heilongjiang', 'nefu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-neau', 'Northeast Agricultural University', 'Harbin', 'Heilongjiang', 'neau.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-jlu', 'Jilin University', 'Changchun', 'Jilin', 'jlu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-nenu', 'Northeast Normal University', 'Changchun', 'Jilin', 'nenu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-ybu', 'Yanbian University', 'Yanji', 'Jilin', 'ybu.edu.cn', 'Project 211 · Double First-Class'],

  // Hunan
  ['uni-cn-csu', 'Central South University', 'Changsha', 'Hunan', 'csu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-hnu', 'Hunan University', 'Changsha', 'Hunan', 'hnu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-hunnu', 'Hunan Normal University', 'Changsha', 'Hunan', 'hunnu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-xtu', 'Xiangtan University', 'Xiangtan', 'Hunan', 'xtu.edu.cn', 'Double First-Class'],

  // Fujian
  ['uni-cn-xmu', 'Xiamen University', 'Xiamen', 'Fujian', 'xmu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-fzu', 'Fuzhou University', 'Fuzhou', 'Fujian', 'fzu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-fafu', 'Fujian Agriculture and Forestry University', 'Fuzhou', 'Fujian', 'fafu.edu.cn', 'Public Provincial University'],

  // Anhui
  ['uni-cn-ahu', 'Anhui University', 'Hefei', 'Anhui', 'ahu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-hfut', 'Hefei University of Technology', 'Hefei', 'Anhui', 'hfut.edu.cn', 'Project 211 · Double First-Class'],

  // Other Provinces & Autonomous Regions (Project 985/211 & Double First-Class)
  ['uni-cn-lzu', 'Lanzhou University', 'Lanzhou', 'Gansu', 'lzu.edu.cn', 'Project 985 · Double First-Class'],
  ['uni-cn-zzu', 'Zhengzhou University', 'Zhengzhou', 'Henan', 'zzu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-henu', 'Henan University', 'Kaifeng', 'Henan', 'henu.edu.cn', 'Double First-Class'],
  ['uni-cn-ynu', 'Yunnan University', 'Kunming', 'Yunnan', 'ynu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-xju', 'Xinjiang University', 'Urumqi', 'Xinjiang', 'xju.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-shzu', 'Shihezi University', 'Shihezi', 'Xinjiang', 'shzu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-gxu', 'Guangxi University', 'Nanning', 'Guangxi', 'gxu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-gzu', 'Guizhou University', 'Guiyang', 'Guizhou', 'gzu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-ncu', 'Nanchang University', 'Nanchang', 'Jiangxi', 'ncu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-tyut', 'Taiyuan University of Technology', 'Taiyuan', 'Shanxi', 'tyut.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-sxu', 'Shanxi University', 'Taiyuan', 'Shanxi', 'sxu.edu.cn', 'Double First-Class'],
  ['uni-cn-imu', 'Inner Mongolia University', 'Hohhot', 'Inner Mongolia', 'imu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-nxu', 'Ningxia University', 'Yinchuan', 'Ningxia', 'nxu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-qhu', 'Qinghai University', 'Xining', 'Qinghai', 'qhu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-hainu', 'Hainan University', 'Haikou', 'Hainan', 'hainanu.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-utibet', 'Tibet University', 'Lhasa', 'Tibet', 'utibet.edu.cn', 'Project 211 · Double First-Class'],
  ['uni-cn-westlake', 'Westlake University', 'Hangzhou', 'Zhejiang', 'westlake.edu.cn', 'Research University', 'Private'],
];

export const CHINA_DIRECTORY_ADDITIONS: UniversityProfile[] = ROWS.map(
  ([id, name, city, region, officialDomain, networkLabel, institutionType]) =>
    buildDirectoryEntry({
      id,
      name,
      country: 'China',
      specificCountry: 'China',
      city,
      region,
      institutionType: institutionType ?? 'Public',
      officialDomain,
      networkLabel,
      teachingLanguage: 'Chinese',
      nationalPortalName: CHINA_PORTAL_NAME,
      nationalPortalUrl: CHINA_PORTAL_URL,
      sourceName: CHINA_SOURCE_NAME,
      sourceUrl: CHINA_SOURCE_URL,
    })
);
