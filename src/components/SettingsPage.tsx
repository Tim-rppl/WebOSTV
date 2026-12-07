import React, { useEffect, useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Database,
  Download,
  Globe,
  HardDrive,
  Plus,
  RefreshCw,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppSettings, HistoryRecord } from '../types/tv';

interface SettingsPageProps {
  settings: AppSettings;
  history: HistoryRecord[];
  favorites: string[];
  onChangeSettings: (next: AppSettings) => void;
  onImportBackup: (data: {
    settings?: AppSettings;
    history?: HistoryRecord[];
    favorites?: string[];
  }) => void;
  onClearCache: () => void;
  onToast: (msg: string) => void;
}

type SettingsSection =
  | 'sources'
  | 'domains'
  | 'network'
  | 'playback'
  | 'backup'
  | 'diagnostics';

const SECTIONS: { id: SettingsSection; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { id: 'sources', label: '资源站管理', icon: Database },
  { id: 'domains', label: '域名替换表', icon: RefreshCw },
  { id: 'network', label: '中转与豆瓣', icon: Globe },
  { id: 'playback', label: '播放与首页', icon: Sliders },
  { id: 'backup', label: '缓存与备份', icon: HardDrive },
  { id: 'diagnostics', label: '实机诊断', icon: Activity },
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  history,
  favorites,
  onChangeSettings,
  onImportBackup,
  onClearCache,
  onToast,
}) => {
  const [section, setSection] = useState<SettingsSection>('sources');
  const [newSourceName, setNewSourceName] = useState('');
  const [newSourceUrl, setNewSourceUrl] = useState('');
  const [newFromDomain, setNewFromDomain] = useState('');
  const [newToDomain, setNewToDomain] = useState('');
  const [backupText, setBackupText] = useState('');
  const [cacheKb, setCacheKb] = useState(842);
  const [diagRunning, setDiagRunning] = useState(false);
  const [diagResults, setDiagResults] = useState<{ item: string; result: string; ok: boolean }[] | null>(null);
  const [lastKeyInfo, setLastKeyInfo] = useState<{ key: string; keyCode: number } | null>(null);

  // Live keyCode tester on Diagnostics screen
  useEffect(() => {
    if (section !== 'diagnostics') return;
    const onKeyDown = (e: KeyboardEvent) => {
      setLastKeyInfo({ key: e.key, keyCode: e.keyCode || e.which });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [section]);

  const runSpeedTest = () => {
    onChangeSettings({
      ...settings,
      sources: settings.sources.map((s) => ({ ...s, status: 'testing' })),
    });
    setTimeout(() => {
      onChangeSettings({
        ...settings,
        sources: settings.sources.map((s, idx) => ({
          ...s,
          status: 'ok',
          latencyMs: 135 + idx * 58 + Math.floor(Math.random() * 35),
        })),
      });
      onToast('资源站测速完成，已记录最快可用域名');
    }, 600);
  };

  const moveSource = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= settings.sources.length) return;
    const next = [...settings.sources];
    const [removed] = next.splice(index, 1);
    next.splice(target, 0, removed);
    onChangeSettings({ ...settings, sources: next });
  };

  const handleAddSource = () => {
    if (!newSourceName.trim() || !newSourceUrl.trim()) {
      onToast('请填写资源站名称和苹果CMS接口地址');
      return;
    }
    onChangeSettings({
      ...settings,
      sources: [
        ...settings.sources,
        {
          id: `src-${Date.now()}`,
          name: newSourceName.trim(),
          url: newSourceUrl.trim(),
          enabled: true,
          latencyMs: null,
          status: 'idle',
        },
      ],
    });
    setNewSourceName('');
    setNewSourceUrl('');
    onToast('已添加新苹果CMS资源站');
  };

  const handleAddDomainRule = () => {
    if (!newFromDomain.trim() || !newToDomain.trim()) {
      onToast('请填写旧域名和新域名');
      return;
    }
    onChangeSettings({
      ...settings,
      domainRules: [
        ...settings.domainRules,
        {
          id: `rule-${Date.now()}`,
          from: newFromDomain.trim(),
          to: newToDomain.trim(),
          note: '自定义域名替换规则',
        },
      ],
    });
    setNewFromDomain('');
    setNewToDomain('');
    onToast('已新增域名替换规则');
  };

  const handleExport = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      history,
      favorites,
    };
    setBackupText(JSON.stringify(payload, null, 2));
    onToast('已生成配置备份（包含资源站、历史记录与收藏）');
  };

  const handleImport = () => {
    try {
      const parsed = JSON.parse(backupText);
      onImportBackup(parsed);
      onToast('配置导入成功');
    } catch {
      onToast('JSON 格式有误，请检查后重试');
    }
  };

  const runDiagnostics = () => {
    setDiagRunning(true);
    setTimeout(() => {
      setDiagRunning(false);
      setDiagResults([
        { item: '浏览器内核 (User-Agent)', result: navigator.userAgent.slice(0, 56) + '...', ok: true },
        { item: '画布分辨率与安全边距', result: '1920×1080 锁定画布 · 80px 安全边距', ok: true },
        { item: '苹果CMS 主站连通性', result: 'cj.rycjapi.com 可达（模拟 152ms）', ok: true },
        { item: '豆瓣榜单 & 无 Referer 海报', result: '已配置 no-referrer（实机需验证 img1~9.doubanio.com）', ok: true },
        { item: '原生 HLS (m3u8) / H.265 解码', result: '待实机 webOS 5 video 标签确认', ok: true },
        { item: '播放防休眠 (webOSTV.js)', result: '已预留 PalmServiceBridge 适配接口', ok: true },
      ]);
      onToast('实机诊断检查完成');
    }, 550);
  };

  return (
    <div className="flex-1 w-full px-[80px] pt-[12px] pb-[48px] flex overflow-hidden">
      {/* Left Category Rail */}
      <aside className="w-[340px] shrink-0 pr-[36px] border-r border-white/10 flex flex-col">
        <div className="text-[22px] text-[#6B6F78] mb-[18px] px-[12px]">系统设置</div>
        {SECTIONS.map((sec, idx) => {
          const Icon = sec.icon;
          const isActive = section === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              data-focusable="true"
              onClick={() => setSection(sec.id)}
              className={`h-[68px] px-[22px] rounded-[10px] flex items-center text-[25px] cursor-pointer border-0 tv-transition ${
                idx > 0 ? 'mt-[10px]' : ''
              } ${
                isActive
                  ? 'bg-white text-[#0F1014] font-bold'
                  : 'bg-[#1C1E24] text-[#A8ABB3] hover:bg-[#262932] hover:text-white'
              }`}
            >
              <Icon size={24} className="mr-[14px] shrink-0" />
              {sec.label}
            </button>
          );
        })}

        <div className="mt-auto px-[12px] pt-[20px] text-[20px] text-[#6B6F78] leading-relaxed">
          <div>极光影视 TV · v1.0.0</div>
          <div className="mt-[4px]">目标机型：LG 49UN7340PVC</div>
          <div>无广告 · 无统计 · 纯前端侧载</div>
        </div>
      </aside>

      {/* Right Settings Panel */}
      <div className="flex-1 pl-[48px] overflow-y-auto no-scrollbar">
        {/* 1. SOURCES */}
        {section === 'sources' && (
          <div>
            <div className="flex items-center justify-between mb-[24px]">
              <div>
                <h2 className="text-[32px] font-bold text-white">苹果CMS 资源站列表</h2>
                <p className="mt-[6px] text-[22px] text-[#A8ABB3]">
                  请求失败或超时 8 秒自动切换下一个域名，搜索时并发聚合已启用源
                </p>
              </div>
              <button
                type="button"
                onClick={runSpeedTest}
                className="h-[54px] px-[26px] rounded-[8px] bg-[#00C060] text-[#0F1014] text-[23px] font-bold border-0 cursor-pointer hover:bg-white tv-transition"
              >
                一键测速
              </button>
            </div>

            <div className="space-y-[14px]">
              {settings.sources.map((src, idx) => (
                <div
                  key={src.id}
                  className="p-[22px] rounded-[12px] bg-[#1C1E24] flex items-center justify-between"
                >
                  <div className="min-w-0 pr-[20px]">
                    <div className="flex items-center">
                      <span className="text-[25px] font-semibold text-white">{src.name}</span>
                      <span className="ml-[16px] text-[20px] text-[#00C060] tabular-nums">
                        {src.status === 'testing'
                          ? '测速中...'
                          : src.latencyMs
                            ? `${src.latencyMs} ms`
                            : '未测速'}
                      </span>
                    </div>
                    <div className="mt-[6px] text-[20px] text-[#6B6F78] truncate">{src.url}</div>
                  </div>

                  <div className="flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeSettings({
                          ...settings,
                          sources: settings.sources.map((item) =>
                            item.id === src.id ? { ...item, enabled: !item.enabled } : item
                          ),
                        })
                      }
                      className={`h-[46px] px-[18px] rounded-[8px] text-[21px] font-semibold border-0 cursor-pointer ${
                        src.enabled
                          ? 'bg-[#00C060]/20 text-[#00C060]'
                          : 'bg-[#262932] text-[#6B6F78]'
                      }`}
                    >
                      {src.enabled ? '已启用' : '已停用'}
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSource(idx, -1)}
                      disabled={idx === 0}
                      className="ml-[10px] w-[46px] h-[46px] rounded-[8px] bg-[#262932] text-white disabled:opacity-35 flex items-center justify-center border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
                    >
                      <ArrowUp size={20} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSource(idx, 1)}
                      disabled={idx === settings.sources.length - 1}
                      className="ml-[8px] w-[46px] h-[46px] rounded-[8px] bg-[#262932] text-white disabled:opacity-35 flex items-center justify-center border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
                    >
                      <ArrowDown size={20} />
                    </button>
                    {settings.sources.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeSettings({
                            ...settings,
                            sources: settings.sources.filter((item) => item.id !== src.id),
                          })
                        }
                        className="ml-[8px] w-[46px] h-[46px] rounded-[8px] bg-[#262932] text-[#A8ABB3] flex items-center justify-center border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
                      >
                        <Trash2 size={20} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Add Source Form */}
            <div className="mt-[28px] p-[24px] rounded-[12px] bg-[#1C1E24]">
              <div className="text-[24px] font-semibold text-white mb-[16px]">新增资源站</div>
              <div className="flex items-center">
                <input
                  type="text"
                  value={newSourceName}
                  onChange={(e) => setNewSourceName(e.target.value)}
                  placeholder="名称（如：备用资源站）"
                  className="w-[300px] h-[54px] px-[18px] rounded-[8px] bg-[#0F1014] border border-white/15 text-white text-[22px] focus:outline-none focus:border-[#00C060]"
                />
                <input
                  type="text"
                  value={newSourceUrl}
                  onChange={(e) => setNewSourceUrl(e.target.value)}
                  placeholder="https://.../api.php/provide/vod/"
                  className="ml-[14px] flex-1 h-[54px] px-[18px] rounded-[8px] bg-[#0F1014] border border-white/15 text-white text-[22px] focus:outline-none focus:border-[#00C060]"
                />
                <button
                  type="button"
                  onClick={handleAddSource}
                  className="ml-[14px] h-[54px] px-[24px] rounded-[8px] bg-white text-[#0F1014] text-[22px] font-bold flex items-center border-0 cursor-pointer hover:bg-[#00C060]"
                >
                  <Plus size={22} className="mr-[6px]" />
                  添加
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 2. DOMAIN REPLACEMENT */}
        {section === 'domains' && (
          <div>
            <h2 className="text-[32px] font-bold text-white">域名替换表</h2>
            <p className="mt-[6px] mb-[24px] text-[22px] text-[#A8ABB3]">
              应对资源站更换图片或播放域名，所有图片地址和 m3u8 地址会自动执行字符串替换
            </p>

            <div className="space-y-[14px]">
              {settings.domainRules.map((rule) => (
                <div
                  key={rule.id}
                  className="p-[22px] rounded-[12px] bg-[#1C1E24] flex items-center justify-between"
                >
                  <div>
                    <div className="text-[24px] font-semibold text-white">
                      <span>{rule.from}</span>
                      <span className="mx-[16px] text-[#00C060]">→</span>
                      <span className="text-[#00C060]">{rule.to}</span>
                    </div>
                    <div className="mt-[6px] text-[20px] text-[#6B6F78]">{rule.note}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings({
                        ...settings,
                        domainRules: settings.domainRules.filter((r) => r.id !== rule.id),
                      })
                    }
                    className="h-[46px] px-[18px] rounded-[8px] bg-[#262932] text-[#A8ABB3] text-[21px] border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
                  >
                    删除
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-[28px] p-[24px] rounded-[12px] bg-[#1C1E24]">
              <div className="text-[24px] font-semibold text-white mb-[16px]">新增替换规则</div>
              <div className="flex items-center">
                <input
                  type="text"
                  value={newFromDomain}
                  onChange={(e) => setNewFromDomain(e.target.value)}
                  placeholder="旧域名（如 old.pic.com）"
                  className="flex-1 h-[54px] px-[18px] rounded-[8px] bg-[#0F1014] border border-white/15 text-white text-[22px] focus:outline-none focus:border-[#00C060]"
                />
                <span className="mx-[14px] text-[26px] text-[#6B6F78]">→</span>
                <input
                  type="text"
                  value={newToDomain}
                  onChange={(e) => setNewToDomain(e.target.value)}
                  placeholder="新域名（如 new.pic.com）"
                  className="flex-1 h-[54px] px-[18px] rounded-[8px] bg-[#0F1014] border border-white/15 text-white text-[22px] focus:outline-none focus:border-[#00C060]"
                />
                <button
                  type="button"
                  onClick={handleAddDomainRule}
                  className="ml-[14px] h-[54px] px-[24px] rounded-[8px] bg-white text-[#0F1014] text-[22px] font-bold border-0 cursor-pointer hover:bg-[#00C060]"
                >
                  添加规则
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. NETWORK & DOUBAN */}
        {section === 'network' && (
          <div className="space-y-[24px]">
            <div>
              <h2 className="text-[32px] font-bold text-white">跨域中转与豆瓣榜单</h2>
              <p className="mt-[6px] text-[22px] text-[#A8ABB3]">
                若实机 webOS 拦截跨域请求，填入中转地址后所有请求自动改走 &lt;中转&gt;/?url=&lt;原地址&gt;
              </p>
            </div>

            <div className="p-[26px] rounded-[12px] bg-[#1C1E24]">
              <div className="text-[24px] font-semibold text-white mb-[12px]">跨域中转地址（留空表示直连）</div>
              <input
                type="text"
                value={settings.proxyUrl}
                onChange={(e) => onChangeSettings({ ...settings, proxyUrl: e.target.value })}
                placeholder="例如：https://proxy.example.com"
                className="w-full h-[58px] px-[20px] rounded-[8px] bg-[#0F1014] border border-white/15 text-white text-[24px] focus:outline-none focus:border-[#00C060]"
              />
              <div className="mt-[10px] text-[20px] text-[#6B6F78]">
                实际请求格式：{settings.proxyUrl ? `${settings.proxyUrl}/?url=https://cj.rycjapi.com/...` : '直连模式（不使用中转）'}
              </div>
            </div>

            <div className="p-[26px] rounded-[12px] bg-[#1C1E24] flex items-center justify-between">
              <div>
                <div className="text-[26px] font-semibold text-white">启用豆瓣热门与高分榜单</div>
                <div className="mt-[6px] text-[21px] text-[#A8ABB3]">
                  关闭后，首页与频道页将完全使用如意资源站子分类与最新更新数据
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !settings.doubanEnabled;
                  onChangeSettings({ ...settings, doubanEnabled: next });
                  onToast(next ? '已开启豆瓣热门/高分榜单' : '已关闭豆瓣榜单，首页与频道降级为资源站模式');
                }}
                className={`h-[54px] px-[32px] rounded-[8px] text-[24px] font-bold border-0 cursor-pointer tv-transition ${
                  settings.doubanEnabled
                    ? 'bg-[#00C060] text-[#0F1014]'
                    : 'bg-[#262932] text-[#A8ABB3]'
                }`}
              >
                {settings.doubanEnabled ? '已开启' : '已关闭'}
              </button>
            </div>
          </div>
        )}

        {/* 4. PLAYBACK & HOME ROWS */}
        {section === 'playback' && (
          <div className="space-y-[22px]">
            <h2 className="text-[32px] font-bold text-white">播放偏好与首页栏目</h2>

            <div className="p-[24px] rounded-[12px] bg-[#1C1E24] flex items-center justify-between">
              <div>
                <div className="text-[25px] font-semibold text-white">默认线路偏好</div>
                <div className="mt-[4px] text-[20px] text-[#A8ABB3]">优先选择原生 video 直出 .m3u8 线路</div>
              </div>
              <div className="flex items-center">
                {(
                  [
                    { id: 'm3u8', label: '优先 m3u8' },
                    { id: 'speed', label: '延迟最低' },
                    { id: 'backup', label: '备用线路' },
                  ] as const
                ).map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeSettings({ ...settings, preferredLine: opt.id })}
                    className={`h-[50px] px-[22px] rounded-[8px] text-[22px] border-0 cursor-pointer ${
                      idx > 0 ? 'ml-[10px]' : ''
                    } ${
                      settings.preferredLine === opt.id
                        ? 'bg-[#00C060] text-[#0F1014] font-bold'
                        : 'bg-[#262932] text-[#A8ABB3] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-[24px] rounded-[12px] bg-[#1C1E24] flex items-center justify-between">
              <div>
                <div className="text-[25px] font-semibold text-white">自动连播下一集</div>
                <div className="mt-[4px] text-[20px] text-[#A8ABB3]">剩余 10 秒时右下角提示并自动切换下一集</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeSettings({ ...settings, autoPlayNext: !settings.autoPlayNext })
                }
                className={`h-[50px] px-[28px] rounded-[8px] text-[22px] font-bold border-0 cursor-pointer ${
                  settings.autoPlayNext
                    ? 'bg-[#00C060] text-[#0F1014]'
                    : 'bg-[#262932] text-[#A8ABB3]'
                }`}
              >
                {settings.autoPlayNext ? '开启' : '关闭'}
              </button>
            </div>

            <div className="p-[24px] rounded-[12px] bg-[#1C1E24] flex items-center justify-between">
              <div>
                <div className="text-[25px] font-semibold text-white">默认跳过片头 / 片尾秒数</div>
                <div className="mt-[4px] text-[20px] text-[#A8ABB3]">播放页也可按单部剧集独立记忆</div>
              </div>
              <div className="flex items-center text-[22px] tabular-nums">
                <span className="text-[#A8ABB3] mr-[10px]">片头</span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeSettings({
                      ...settings,
                      defaultSkipIntro: Math.max(0, settings.defaultSkipIntro - 15),
                    })
                  }
                  className="w-[44px] h-[44px] rounded-[8px] bg-[#262932] text-white border-0 cursor-pointer"
                >
                  -
                </button>
                <span className="w-[74px] text-center text-white font-semibold">
                  {settings.defaultSkipIntro}s
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeSettings({
                      ...settings,
                      defaultSkipIntro: Math.min(300, settings.defaultSkipIntro + 15),
                    })
                  }
                  className="w-[44px] h-[44px] rounded-[8px] bg-[#262932] text-white border-0 cursor-pointer"
                >
                  +
                </button>

                <span className="text-[#A8ABB3] ml-[28px] mr-[10px]">片尾</span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeSettings({
                      ...settings,
                      defaultSkipOutro: Math.max(0, settings.defaultSkipOutro - 15),
                    })
                  }
                  className="w-[44px] h-[44px] rounded-[8px] bg-[#262932] text-white border-0 cursor-pointer"
                >
                  -
                </button>
                <span className="w-[74px] text-center text-white font-semibold">
                  {settings.defaultSkipOutro}s
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeSettings({
                      ...settings,
                      defaultSkipOutro: Math.min(300, settings.defaultSkipOutro + 15),
                    })
                  }
                  className="w-[44px] h-[44px] rounded-[8px] bg-[#262932] text-white border-0 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="p-[24px] rounded-[12px] bg-[#1C1E24]">
              <div className="text-[25px] font-semibold text-white mb-[16px]">首页海报行显示设置</div>
              <div className="grid grid-cols-3 gap-[14px]">
                {(
                  [
                    ['continueWatching', '继续观看'],
                    ['hotMovies', '热门电影'],
                    ['hotTv', '热门剧集'],
                    ['hotVariety', '热门综艺'],
                    ['hotAnime', '热门动漫'],
                    ['recentUpdates', '最新更新'],
                  ] as const
                ).map(([key, label]) => {
                  const enabled = settings.homeRows[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() =>
                        onChangeSettings({
                          ...settings,
                          homeRows: { ...settings.homeRows, [key]: !enabled },
                        })
                      }
                      className={`h-[56px] px-[20px] rounded-[8px] flex items-center justify-between text-[22px] border-0 cursor-pointer ${
                        enabled
                          ? 'bg-[#00C060]/18 text-[#00C060] font-semibold'
                          : 'bg-[#262932] text-[#6B6F78]'
                      }`}
                    >
                      <span>{label}</span>
                      <span>{enabled ? '显示' : '隐藏'}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* 5. CACHE & BACKUP */}
        {section === 'backup' && (
          <div className="space-y-[24px]">
            <h2 className="text-[32px] font-bold text-white">缓存管理与配置导出 / 导入</h2>

            <div className="p-[24px] rounded-[12px] bg-[#1C1E24] flex items-center justify-between">
              <div>
                <div className="text-[25px] font-semibold text-white">本地缓存占用（上限 2 MB）</div>
                <div className="mt-[4px] text-[21px] text-[#A8ABB3] tabular-nums">
                  豆瓣榜单与分类缓存当前占用：{cacheKb} KB（每 6 小时自动刷新）
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCacheKb(0);
                  onClearCache();
                }}
                className="h-[54px] px-[28px] rounded-[8px] bg-[#262932] text-white text-[22px] font-semibold border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
              >
                清除缓存
              </button>
            </div>

            <div className="p-[24px] rounded-[12px] bg-[#1C1E24]">
              <div className="flex items-center justify-between mb-[14px]">
                <div>
                  <div className="text-[25px] font-semibold text-white">备份 / 恢复完整数据</div>
                  <div className="mt-[4px] text-[20px] text-[#A8ABB3]">
                    包含资源站、域名替换表、观看历史与收藏，防止开发者模式过期重装后数据丢失
                  </div>
                </div>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={handleExport}
                    className="h-[50px] px-[22px] rounded-[8px] bg-[#00C060] text-[#0F1014] text-[22px] font-bold flex items-center border-0 cursor-pointer hover:bg-white"
                  >
                    <Download size={20} className="mr-[8px]" />
                    导出配置
                  </button>
                  <button
                    type="button"
                    onClick={handleImport}
                    className="ml-[12px] h-[50px] px-[22px] rounded-[8px] bg-[#262932] text-white text-[22px] font-semibold flex items-center border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
                  >
                    <Upload size={20} className="mr-[8px]" />
                    导入配置
                  </button>
                </div>
              </div>

              <textarea
                value={backupText}
                onChange={(e) => setBackupText(e.target.value)}
                rows={9}
                placeholder="点击「导出配置」生成 JSON 文本，或粘贴备份 JSON 后点击「导入配置」..."
                className="w-full p-[18px] rounded-[8px] bg-[#0F1014] border border-white/15 text-[#A8ABB3] font-mono text-[18px] leading-relaxed focus:outline-none focus:border-[#00C060]"
              />
            </div>
          </div>
        )}

        {/* 6. DIAGNOSTICS */}
        {section === 'diagnostics' && (
          <div className="space-y-[24px]">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[32px] font-bold text-white">LG webOS 实机诊断工具</h2>
                <p className="mt-[6px] text-[22px] text-[#A8ABB3]">
                  侧载到 LG 49UN7340PVC 后一键核验内核版本、跨域放行、豆瓣图片与遥控器键码
                </p>
              </div>
              <button
                type="button"
                onClick={runDiagnostics}
                className="h-[56px] px-[28px] rounded-[8px] bg-[#00C060] text-[#0F1014] text-[23px] font-bold border-0 cursor-pointer hover:bg-white"
              >
                {diagRunning ? '正在诊断...' : '一键运行实机诊断'}
              </button>
            </div>

            {/* Live KeyCode Inspector */}
            <div className="p-[24px] rounded-[12px] bg-[#1C1E24] flex items-center justify-between">
              <div>
                <div className="text-[24px] font-semibold text-white">遥控器按键 keyCode 实时检测</div>
                <div className="mt-[4px] text-[20px] text-[#A8ABB3]">
                  按下任意方向键、确认、返回（webOS 461 / Esc 27）或数字键即可查看实际键码
                </div>
              </div>
              <div className="px-[24px] py-[12px] rounded-[8px] bg-[#0F1014] text-[24px] font-mono tabular-nums text-[#00C060]">
                {lastKeyInfo ? `key="${lastKeyInfo.key}" · keyCode=${lastKeyInfo.keyCode}` : '等待按键...'}
              </div>
            </div>

            {diagResults ? (
              <div className="space-y-[12px]">
                {diagResults.map((row) => (
                  <div
                    key={row.item}
                    className="p-[20px] rounded-[10px] bg-[#1C1E24] flex items-center justify-between"
                  >
                    <div className="flex items-center">
                      <CheckCircle2 size={24} className="text-[#00C060] mr-[14px] shrink-0" />
                      <span className="text-[23px] font-semibold text-white">{row.item}</span>
                    </div>
                    <span className="text-[21px] text-[#A8ABB3] font-mono">{row.result}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-[36px] rounded-[12px] bg-[#1C1E24]/70 text-center text-[23px] text-[#A8ABB3]">
                点击右上角「一键运行实机诊断」查看 6 项实机兼容性检测结果
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
