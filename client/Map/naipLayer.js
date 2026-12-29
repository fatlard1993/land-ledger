import L from 'leaflet';

// The USDA's server draws any piece of ground asked for, and keeps no tiles ready made: each tile is asked for by the
// ground it covers, in web Mercator metres
const SERVER = 'https://apps.geo.fpac.usda.gov/geo-imagery/rest/services/naip/conus_naip/ImageServer/exportImage';
const HALF_WORLD = 20037508.342789244;

/**
 * The address of the USDA's aerial picture for a map tile
 * @param {{x: number, y: number, z: number}} tile - The tile
 * @returns {string} The picture's address
 */
export const naipTileUrl = ({ x, y, z }) => {
	const size = (2 * HALF_WORLD) / 2 ** z;
	const west = x * size - HALF_WORLD;
	const north = HALF_WORLD - y * size;
	const query = new URLSearchParams({
		bbox: [west, north - size, west + size, north].join(','),
		bboxSR: 3857,
		imageSR: 3857,
		size: '256,256',
		format: 'jpgpng',
		transparent: true,
		f: 'image',
	});

	return `${SERVER}?${query}`;
};

const NaipLayer = L.TileLayer.extend({
	getTileUrl({ x, y }) {
		return naipTileUrl({ x, y, z: this._getZoomForUrl() });
	},
});

/** USDA NAIP aerial pictures, about 1m or finer, for the US; past zoom 19 they are only enlarged */
export const naipLayer = () =>
	new NaipLayer('', { attribution: '© USDA FSA · NAIP', maxNativeZoom: 19, maxZoom: 22, crossOrigin: true });
