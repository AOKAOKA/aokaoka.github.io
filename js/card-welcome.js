window.IP_CONFIG = {
	API_KEY: 'd9dl7H3NzOwR0hO7Pz3PtyB2W5', // API密钥 申请地址：https://api.nsmao.net/
	BLOG_LOCATION: {
		lng: 110.722, // 经度
		lat: 19.5629 // 纬度
	},
	CACHE_DURATION: 1000 * 60 * 60, // 可配置缓存时间(默认1小时)
	HOME_PAGE_ONLY: true, // 是否只在首页显示 开启后其它页面将不会显示这个容器
};

const insertAnnouncementComponent = () => {
	// 获取所有公告卡片
	const announcementCards = document.querySelectorAll('.card-widget.card-announcement');
	if (!announcementCards.length) return;

	if (IP_CONFIG.HOME_PAGE_ONLY && !isHomePage()) {
		announcementCards.forEach(card => card.remove());
		return;
	}
	
	if (!document.querySelector('#welcome-info')) return;
	fetchIpInfo();
};

const getWelcomeInfoElement = () => document.querySelector('#welcome-info');

// 请求超时包装：超时不等于请求失败被取消，仅不再等待其结果
const withTimeout = (promise, ms, label) =>
	Promise.race([
		promise,
		new Promise((_, reject) => setTimeout(() => reject(new Error(label + ' 请求超时')), ms))
	]);

// 常见国家英文名 → 中文（免 key 接口返回英文地名；未收录的按原文显示）
const COUNTRY_CN = {
	"China": "中国",
	"United States": "美国",
	"United States of America": "美国",
	"Japan": "日本",
	"South Korea": "韩国",
	"Korea": "韩国",
	"North Korea": "朝鲜",
	"Russia": "俄罗斯",
	"France": "法国",
	"Germany": "德国",
	"Australia": "澳大利亚",
	"Canada": "加拿大",
	"Singapore": "新加坡",
	"United Kingdom": "英国",
	"Hong Kong": "中国香港",
	"Taiwan": "中国台湾",
	"Macao": "中国澳门",
	"Macau": "中国澳门",
	"Malaysia": "马来西亚",
	"Thailand": "泰国",
	"Vietnam": "越南",
	"Viet Nam": "越南",
	"India": "印度",
	"Indonesia": "印度尼西亚",
	"Philippines": "菲律宾",
	"New Zealand": "新西兰",
	"Italy": "意大利",
	"Spain": "西班牙",
	"Netherlands": "荷兰",
	"Switzerland": "瑞士",
	"Sweden": "瑞典",
	"Norway": "挪威",
	"Finland": "芬兰",
	"Denmark": "丹麦",
	"Poland": "波兰",
	"Brazil": "巴西",
	"Mexico": "墨西哥",
	"Argentina": "阿根廷",
	"South Africa": "南非",
	"Egypt": "埃及",
	"Turkey": "土耳其",
	"Saudi Arabia": "沙特阿拉伯",
	"United Arab Emirates": "阿联酋",
	"Israel": "以色列",
	"Ukraine": "乌克兰",
	"Kazakhstan": "哈萨克斯坦",
	"Mongolia": "蒙古",
	"Pakistan": "巴基斯坦",
	"Bangladesh": "孟加拉国",
	"Myanmar": "缅甸",
	"Cambodia": "柬埔寨",
	"Laos": "老挝",
	"Nepal": "尼泊尔",
	"Sri Lanka": "斯里兰卡",
	"Ireland": "爱尔兰",
	"Belgium": "比利时",
	"Austria": "奥地利",
	"Portugal": "葡萄牙",
	"Greece": "希腊",
	"Czechia": "捷克",
	"Czech Republic": "捷克",
	"Hungary": "匈牙利",
	"Romania": "罗马尼亚",
	"Chile": "智利",
	"Peru": "秘鲁",
	"Colombia": "哥伦比亚"
};
const COUNTRY_CN_LOWER = Object.fromEntries(
	Object.entries(COUNTRY_CN).map(([k, v]) => [k.toLowerCase(), v])
);
const toCnCountry = (c) => {
	if (!c) return c;
	const text = String(c).trim();
	return COUNTRY_CN[text] || COUNTRY_CN_LOWER[text.toLowerCase()] || text;
};

// 中国省级行政区英文名 → 中文（免 key 接口返回英文地名）
const PROVINCE_CN = {
	"beijing": "北京市",
	"tianjin": "天津市",
	"hebei": "河北省",
	"shanxi": "山西省",
	"inner mongolia": "内蒙古自治区",
	"nei mongol": "内蒙古自治区",
	"liaoning": "辽宁省",
	"jilin": "吉林省",
	"heilongjiang": "黑龙江省",
	"shanghai": "上海市",
	"jiangsu": "江苏省",
	"zhejiang": "浙江省",
	"anhui": "安徽省",
	"fujian": "福建省",
	"jiangxi": "江西省",
	"shandong": "山东省",
	"henan": "河南省",
	"hubei": "湖北省",
	"hunan": "湖南省",
	"guangdong": "广东省",
	"guangxi": "广西壮族自治区",
	"guangxi zhuang": "广西壮族自治区",
	"hainan": "海南省",
	"chongqing": "重庆市",
	"sichuan": "四川省",
	"guizhou": "贵州省",
	"yunnan": "云南省",
	"tibet": "西藏自治区",
	"xizang": "西藏自治区",
	"shaanxi": "陕西省",
	"gansu": "甘肃省",
	"qinghai": "青海省",
	"ningxia": "宁夏回族自治区",
	"ningxia hui": "宁夏回族自治区",
	"xinjiang": "新疆维吾尔自治区",
	"xinjiang uygur": "新疆维吾尔自治区",
	"xinjiang uyghur": "新疆维吾尔自治区",
	"taiwan": "台湾省",
	"hong kong": "香港特别行政区",
	"macau": "澳门特别行政区",
	"macao": "澳门特别行政区"
};

// 中国主要城市英文名 → 中文
const CITY_CN = {
	"beijing": "北京市",
	"shanghai": "上海市",
	"tianjin": "天津市",
	"chongqing": "重庆市",
	"guangzhou": "广州市",
	"shenzhen": "深圳市",
	"zhuhai": "珠海市",
	"foshan": "佛山市",
	"dongguan": "东莞市",
	"zhongshan": "中山市",
	"huizhou": "惠州市",
	"yangjiang": "阳江市",
	"shantou": "汕头市",
	"hangzhou": "杭州市",
	"ningbo": "宁波市",
	"wenzhou": "温州市",
	"jiaxing": "嘉兴市",
	"shaoxing": "绍兴市",
	"jinhua": "金华市",
	"suzhou": "苏州市",
	"nanjing": "南京市",
	"wuxi": "无锡市",
	"changzhou": "常州市",
	"nantong": "南通市",
	"xuzhou": "徐州市",
	"yangzhou": "扬州市",
	"chengdu": "成都市",
	"mianyang": "绵阳市",
	"wuhan": "武汉市",
	"yichang": "宜昌市",
	"xiangyang": "襄阳市",
	"changsha": "长沙市",
	"zhuzhou": "株洲市",
	"zhengzhou": "郑州市",
	"luoyang": "洛阳市",
	"kaifeng": "开封市",
	"nanyang": "南阳市",
	"xinyang": "信阳市",
	"zhumadian": "驻马店市",
	"huanggang": "黄冈市",
	"xian": "西安市",
	"xianyang": "咸阳市",
	"lanzhou": "兰州市",
	"xining": "西宁市",
	"yinchuan": "银川市",
	"urumqi": "乌鲁木齐市",
	"lhasa": "拉萨市",
	"hohhot": "呼和浩特市",
	"taiyuan": "太原市",
	"shijiazhuang": "石家庄市",
	"baoding": "保定市",
	"tangshan": "唐山市",
	"jinan": "济南市",
	"qingdao": "青岛市",
	"yantai": "烟台市",
	"weifang": "潍坊市",
	"linyi": "临沂市",
	"shenyang": "沈阳市",
	"dalian": "大连市",
	"changchun": "长春市",
	"harbin": "哈尔滨市",
	"hefei": "合肥市",
	"wuhu": "芜湖市",
	"fuzhou": "福州市",
	"xiamen": "厦门市",
	"quanzhou": "泉州市",
	"nanchang": "南昌市",
	"nanning": "南宁市",
	"guilin": "桂林市",
	"haikou": "海口市",
	"sanya": "三亚市",
	"kunming": "昆明市",
	"guiyang": "贵阳市",
	"zunyi": "遵义市",
	"langfang": "廊坊市"
};

const stripEnSuffix = (s) => String(s || '').trim().toLowerCase()
	.replace(/[.'’]/g, '')
	.replace(/\s+(municipality|province|autonomous region|special administrative region|sar|city|shi|sheng|zizhiqu)$/, '')
	.trim();

const toCnPlace = (map, value) => {
	if (!value) return '';
	const text = String(value).trim();
	if (/[一-鿿]/.test(text)) return text;
	const key = stripEnSuffix(text);
	return map[key] || '';
};

// 把接口返回的英文地名转成中文；中国境内无法翻译的英文城市名直接省略，避免界面露出英文
const localizePlace = (rawCountry, rawProv, rawCity) => {
	const country = toCnCountry(rawCountry);
	if (country !== "中国") {
		return { country, prov: rawProv || '', city: rawCity || '' };
	}
	return {
		country,
		prov: toCnPlace(PROVINCE_CN, rawProv),
		city: toCnPlace(CITY_CN, rawCity)
	};
};

// 逐个尝试的 IP 查询接口，全部返回 {ip, data:{lng,lat,country,prov,city}}
// 1. nsmao（原接口，中文数据；key 失效或服务恢复前会先失败再降级）
// 2. ipapi.co（免 key，英文地名 + 经纬度，CORS 按来源放行）
// 3. api.ip.sb（免 key，英文地名 + 经纬度，CORS 全放行）
const IP_PROVIDERS = [
	async () => {
		const r = await fetch(`https://api.nsmao.net/api/ipip/query?key=${encodeURIComponent(IP_CONFIG.API_KEY)}`);
		if (!r.ok) throw new Error('nsmao 网络响应不正常');
		const j = await r.json();
		if (!j || !j.data || j.data.lng == null) throw new Error('nsmao 数据缺失');
		return j;
	},
	async () => {
		const r = await fetch('https://ipapi.co/json/');
		if (!r.ok) throw new Error('ipapi.co 响应异常');
		const j = await r.json();
		if (j.error || !j.ip) throw new Error(j.reason || 'ipapi.co 数据缺失');
		return {
			ip: j.ip,
			data: {
				lng: j.longitude,
				lat: j.latitude,
				country: toCnCountry(j.country_name || ''),
				prov: j.region || '',
				city: j.city || ''
			}
		};
	},
	async () => {
		const r = await fetch('https://api.ip.sb/geoip');
		if (!r.ok) throw new Error('ip.sb 响应异常');
		const j = await r.json();
		if (!j.ip) throw new Error('ip.sb 数据缺失');
		return {
			ip: j.ip,
			data: {
				lng: j.longitude,
				lat: j.latitude,
				country: toCnCountry(j.country || ''),
				prov: j.region || '',
				city: j.city || ''
			}
		};
	}
];

const fetchIpData = async () => {
	let lastError;
	for (const provider of IP_PROVIDERS) {
		try {
			return await withTimeout(provider(), 8000, 'IP接口');
		} catch (error) {
			lastError = error;
			console.warn('[card-welcome] IP接口失败，尝试下一个:', error && error.message);
		}
	}
	throw lastError || new Error('所有IP接口均不可用');
};

const showWelcome = ({
	data,
	ip
}) => {
	if (!data) return showErrorMessage();

	const {
		lng,
		lat,
		country: rawCountry,
		prov: rawProv,
		city: rawCity
	} = data;
	const welcomeInfo = getWelcomeInfoElement();
	if (!welcomeInfo) return;

	const { country, prov, city } = localizePlace(rawCountry, rawProv, rawCity);
	const hasCoord = lng != null && lat != null;
	const dist = hasCoord ? calculateDistance(lng, lat) : null;
	const ipDisplay = ip ? formatIpDisplay(ip) : '未知';
	const pos = formatLocation(country, prov, city);

	welcomeInfo.style.display = 'block';
	welcomeInfo.style.height = 'auto';
	welcomeInfo.innerHTML = generateWelcomeMessage(pos, dist, ipDisplay, country, prov, city);
};

const calculateDistance = (lng, lat) => {
	const R = 6371; // 地球半径(km)
	const rad = Math.PI / 180;
	const dLat = (lat - IP_CONFIG.BLOG_LOCATION.lat) * rad;
	const dLon = (lng - IP_CONFIG.BLOG_LOCATION.lng) * rad;
	const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.cos(IP_CONFIG.BLOG_LOCATION.lat * rad) * Math.cos(lat * rad) *
		Math.sin(dLon / 2) * Math.sin(dLon / 2);

	return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};
const formatIpDisplay = (ip) => ip && ip.includes(":") ? "<br>好复杂，咱看不懂~(ipv6)" : ip;
const formatLocation = (country, prov, city) => {
	if (!country) return '神秘地区';
	if (country !== "中国") return country;
	const parts = [...new Set([prov, city].filter(Boolean))];
	return parts.length ? parts.join(' ') : '中国';
};

const generateWelcomeMessage = (pos, dist, ipDisplay, country, prov, city) => `
    欢迎来自 <b>${pos}</b> 的小友💖<br>
    ${dist != null ? `你当前距博主约 <b>${dist}</b> 公里！<br>` : ''}
    你的IP地址：<b class="ip-address">${ipDisplay}</b><br>
    ${getTimeGreeting()}<br>
    Tip：<b>${getGreeting(country, prov, city)}🍂</b>
`;

const addStyles = () => {
	const style = document.createElement('style');
	style.textContent = `
        #welcome-info {
            user-select: none;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 212px;
            padding: 10px;
            margin-top: 5px;
            border-radius: 12px;
            background-color: var(--anzhiyu-background);
            outline: 1px solid var(--anzhiyu-card-border);
        }
        .loading-spinner {
            width: 50px;
            height: 50px;
            border: 3px solid rgba(0, 0, 0, 0.1);
            border-radius: 50%;
            border-top: 3px solid var(--anzhiyu-main);
            animation: spin 1s linear infinite;
        }
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
        .ip-address {
            filter: blur(5px);
            transition: filter 0.3s ease;
        }
        .ip-address:hover {
            filter: blur(0);
        }
        .error-message {
            color: #ff6565;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
        }
        .error-message p,
        .permission-dialog p {
            margin: 0;
        }
        .error-icon {
            font-size: 3rem;
        }
        #retry-button {
            margin: 0 5px;
            color: var(--anzhiyu-main);
            transition: transform 0.3s ease;
        }
        #retry-button:hover {
            transform: rotate(180deg);
        }
        .permission-dialog {
            text-align: center;
        }
        .permission-dialog button {
            margin: 10px 5px;
            padding: 5px 10px;
            border: none;
            border-radius: 5px;
            background-color: var(--anzhiyu-main);
            color: white;
            transition: opacity 0.3s ease;
        }
        .permission-dialog button:hover {
            opacity: 0.8;
        }
    `;
	document.head.appendChild(style);
};

// 位置权限相关函数
const checkLocationPermission = () => localStorage.getItem('locationPermission') === 'granted';
const saveLocationPermission = (permission) => {
	localStorage.setItem('locationPermission', permission);
};
const showLocationPermissionDialog = () => {
	const welcomeInfoElement = document.getElementById("welcome-info");
	welcomeInfoElement.innerHTML = `
        <div class="permission-dialog">
            <div class="error-icon">❓</div>
            <p>是否允许访问您的位置信息？</p>
            <button data-action="allow">允许</button>
            <button data-action="deny">拒绝</button>
        </div>
    `;

	welcomeInfoElement.addEventListener('click', (e) => {
		if (e.target.tagName === 'BUTTON') {
			const action = e.target.dataset.action;
			const permission = action === 'allow' ? 'granted' : 'denied';
			handleLocationPermission(permission);
		}
	});
};
const handleLocationPermission = (permission) => {
	saveLocationPermission(permission);
	if (permission === 'granted') {
		showLoadingSpinner();
		fetchIpInfo();
	} else {
		showErrorMessage('您已拒绝访问位置信息');
	}
};

const showLoadingSpinner = () => {
	const welcomeInfoElement = document.querySelector("#welcome-info");
	if (!welcomeInfoElement) return;
	welcomeInfoElement.innerHTML = '<div class="loading-spinner"></div>';
};

const IP_CACHE_KEY = 'ip_info_cache_v2';
const getIpInfoFromCache = () => {
	const cached = localStorage.getItem(IP_CACHE_KEY);
	if (!cached) return null;

	const { data, timestamp } = JSON.parse(cached);
	if (Date.now() - timestamp > IP_CONFIG.CACHE_DURATION) {
		localStorage.removeItem(IP_CACHE_KEY);
		return null;
	}
	return data;
};
const setIpInfoCache = (data) => {
	localStorage.setItem(IP_CACHE_KEY, JSON.stringify({
		data,
		timestamp: Date.now()
	}));
};

const fetchIpInfo = async () => {
	if (!checkLocationPermission()) {
		showLocationPermissionDialog();
		return;
	}

	showLoadingSpinner();

	const cachedData = getIpInfoFromCache();
	if (cachedData) {
		showWelcome(cachedData);
		return;
	}

	try {
		const data = await fetchIpData();
		setIpInfoCache(data);
		showWelcome(data);
	} catch (error) {
		console.error('获取IP信息失败:', error);
		showErrorMessage();
	}
};

const greetings = {
	"中国": {
		"北京市": "北——京——欢迎你~~~",
		"天津市": "讲段相声吧",
		"河北省": "山势巍巍成壁垒，天下雄关铁马金戈由此向，无限江山",
		"山西省": "展开坐具长三尺，已占山河五百余",
		"内蒙古自治区": "天苍苍，野茫茫，风吹草低见牛羊",
		"辽宁省": "我想吃烤鸡架！",
		"吉林省": "状元阁就是东北烧烤之王",
		"黑龙江省": "很喜欢哈尔滨大剧院",
		"上海市": "众所周知，中国只有两个城市",
		"江苏省": {
			"南京市": "这是我挺想去的城市啦",
			"苏州市": "上有天堂，下有苏杭",
			"其他": "散装是必须要散装的"
		},
		"浙江省": {
			"杭州市": "东风渐绿西湖柳，雁已还人未南归",
			"其他": "望海楼明照曙霞,护江堤白蹋晴沙"
		},
		"河南省": {
			"郑州市": "豫州之域，天地之中",
			"信阳市": "品信阳毛尖，悟人间芳华",
			"南阳市": "臣本布衣，躬耕于南阳此南阳非彼南阳！",
			"驻马店市": "峰峰有奇石，石石挟仙气嵖岈山的花很美哦！",
			"开封市": "刚正不阿包青天",
			"洛阳市": "洛阳牡丹甲天下",
			"其他": "可否带我品尝河南烩面啦？"
		},
		"安徽省": "蚌埠住了，芜湖起飞",
		"福建省": "井邑白云间，岩城远带山",
		"江西省": "落霞与孤鹜齐飞，秋水共长天一色",
		"山东省": "遥望齐州九点烟，一泓海水杯中泻",
		"湖北省": {
			"黄冈市": "红安将军县！辈出将才！",
			"其他": "来碗热干面~"
		},
		"湖南省": "74751，长沙斯塔克",
		"广东省": {
			"广州市": "看小蛮腰，喝早茶了嘛~",
			"深圳市": "今天你逛商场了嘛~",
			"阳江市": "阳春合水！博主家乡~ 欢迎来玩~",
			"其他": "来两斤福建人~"
		},
		"广西壮族自治区": "桂林山水甲天下",
		"海南省": "朝观日出逐白浪，夕看云起收霞光",
		"四川省": "康康川妹子",
		"贵州省": "茅台，学生，再塞200",
		"云南省": "玉龙飞舞云缠绕，万仞冰川直耸天",
		"西藏自治区": "躺在茫茫草原上，仰望蓝天",
		"陕西省": "来份臊子面加馍",
		"甘肃省": "羌笛何须怨杨柳，春风不度玉门关",
		"青海省": "牛肉干和老酸奶都好好吃",
		"宁夏回族自治区": "大漠孤烟直，长河落日圆",
		"新疆维吾尔自治区": "驼铃古道丝绸路，胡马犹闻唐汉风",
		"台湾省": "我在这头，大陆在那头",
		"香港特别行政区": "永定贼有残留地鬼嚎，迎击光非岁玉",
		"澳门特别行政区": "性感荷官，在线发牌",
		"其他": "带我去你的城市逛逛吧！"
	},
	"美国": "Let us live in peace!",
	"日本": "よろしく、一緒に桜を見ませんか",
	"俄罗斯": "干了这瓶伏特加！",
	"法国": "C'est La Vie",
	"德国": "Die Zeit verging im Fluge.",
	"澳大利亚": "一起去大堡礁吧！",
	"加拿大": "拾起一片枫叶赠予你",
	"其他": "带我去你的国家逛逛吧"
};

const getGreeting = (country, province, city) => {
	const countryGreeting = greetings[country] || greetings["其他"];
	if (typeof countryGreeting === 'string') {
		return countryGreeting;
	}
	const provinceGreeting = countryGreeting[province] || countryGreeting["其他"];
	if (typeof provinceGreeting === 'string') {
		return provinceGreeting;
	}
	return provinceGreeting[city] || provinceGreeting["其他"] || countryGreeting["其他"];
};
const getTimeGreeting = () => {
	const hour = new Date().getHours();
	if (hour < 11) return "早上好🌤️ ，一日之计在于晨";
	if (hour < 13) return "中午好☀️ ，记得午休喔~";
	if (hour < 17) return "下午好🕞 ，饮茶先啦！";
	if (hour < 19) return "即将下班🚶‍♂️，记得按时吃饭~";
	return "晚上好🌙 ，夜生活嗨起来！";
};

const showErrorMessage = (message = '抱歉，无法获取信息') => {
	const welcomeInfoElement = document.getElementById("welcome-info");
	welcomeInfoElement.innerHTML = `
        <div class="error-message">
            <div class="error-icon">😕</div>
            <p>${message}</p>
            <p>请<i id="retry-button" class="fa-solid fa-arrows-rotate"></i>重试或检查网络连接</p>
        </div>
    `;

	document.getElementById('retry-button').addEventListener('click', fetchIpInfo);
};

const isHomePage = () => {
	return window.location.pathname === '/' || window.location.pathname === '/index.html';
};

// 初始化
document.addEventListener('DOMContentLoaded', () => {
	addStyles();
	insertAnnouncementComponent();
	document.addEventListener('pjax:complete', insertAnnouncementComponent);
});


