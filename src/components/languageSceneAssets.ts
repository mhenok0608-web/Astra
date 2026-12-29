import chineseStationImg from '../assets/images/lang_scene_chinese_station_1798487100190.jpg';
import chineseMarketImg from '../assets/images/lang_scene_chinese_market_1798487101655.jpg';
import germanCampusImg from '../assets/images/lang_scene_german_campus_1798487100344.jpg';
import englishLibraryImg from '../assets/images/lang_scene_english_library_1798487099904.jpg';
import englishCityImg from '../assets/images/lang_scene_english_city_1798487101460.jpg';
import type { LangDashWritingPrompt } from '../types/languageDashboard';

export const SCENE_IMAGE_MAP: Partial<Record<LangDashWritingPrompt['sceneKey'], string>> = {
  chinese_station: chineseStationImg,
  chinese_market: chineseMarketImg,
  german_campus: germanCampusImg,
  english_library: englishLibraryImg,
  english_city: englishCityImg,
};
