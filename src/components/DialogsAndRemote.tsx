import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Gamepad2,
  RotateCcw,
  X,
} from 'lucide-react';
import { getMediaById } from '../data/catalog';
import { DialogState } from '../types/tv';

interface DialogOverlayProps {
  dialog: DialogState;
  isFavorite: (mediaId: string) => boolean;
  onClose: () => void;
  onConfirmExit: () => void;
  onToggleFavorite: (mediaId: string) => void;
  onOpenDetail: (mediaId: string) => void;
  onDeleteHistoryItem: (mediaId: string) => void;
  onClearAllHistory: () => void;
  onSelectVersion: (title: string) => void;
}

export const DialogOverlay: React.FC<DialogOverlayProps> = ({
  dialog,
  isFavorite,
  onClose,
  onConfirmExit,
  onToggleFavorite,
  onOpenDetail,
  onDeleteHistoryItem,
  onClearAllHistory,
  onSelectVersion,
}) => {
  if (dialog.type === 'none') return null;

  const media = dialog.mediaId ? getMediaById(dialog.mediaId) : undefined;

  return (
    <div
      onClick={onClose}
      className="absolute inset-0 z-50 bg-[#0F1014]/88 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-[680px] p-[40px] rounded-[16px] bg-[#1C1E24] border border-white/15"
      >
        {dialog.type === 'exit' && (
          <div>
            <h3 className="text-[34px] font-bold text-white">退出应用？</h3>
            <p className="mt-[12px] text-[24px] text-[#A8ABB3]">
              观看进度、收藏与系统设置均已保存在本地，下次打开将自动恢复。
            </p>
            <div className="mt-[34px] flex items-center justify-end">
              <button
                type="button"
                onClick={onClose}
                className="h-[58px] px-[32px] rounded-[8px] bg-white text-[#0F1014] text-[24px] font-bold border-0 cursor-pointer hover:bg-[#00C060]"
              >
                继续观看
              </button>
              <button
                type="button"
                onClick={onConfirmExit}
                className="ml-[16px] h-[58px] px-[32px] rounded-[8px] bg-[#262932] text-white text-[24px] font-medium border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
              >
                退出应用
              </button>
            </div>
          </div>
        )}

        {dialog.type === 'cardActions' && media && (
          <div>
            <h3 className="text-[32px] font-bold text-white truncate">{media.title}</h3>
            <p className="mt-[6px] text-[22px] text-[#A8ABB3]">
              {media.year} · {media.region} · {media.remarks}
            </p>
            <div className="mt-[28px] space-y-[14px]">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDetail(media.id);
                }}
                className="w-full h-[62px] px-[24px] rounded-[10px] bg-white text-[#0F1014] text-[24px] font-bold text-left border-0 cursor-pointer hover:bg-[#00C060]"
              >
                查看详情与选集
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleFavorite(media.id);
                  onClose();
                }}
                className="w-full h-[62px] px-[24px] rounded-[10px] bg-[#262932] text-white text-[24px] font-medium text-left border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
              >
                {isFavorite(media.id) ? '取消收藏' : '加入我的收藏'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-[58px] px-[24px] rounded-[10px] bg-transparent text-[#A8ABB3] text-[22px] text-left border-0 cursor-pointer hover:text-white"
              >
                返回
              </button>
            </div>
          </div>
        )}

        {dialog.type === 'historyActions' && media && (
          <div>
            <h3 className="text-[32px] font-bold text-white truncate">{media.title}</h3>
            <p className="mt-[8px] text-[22px] text-[#A8ABB3]">管理观看记录</p>
            <div className="mt-[28px] space-y-[14px]">
              <button
                type="button"
                onClick={() => {
                  onDeleteHistoryItem(media.id);
                  onClose();
                }}
                className="w-full h-[62px] px-[24px] rounded-[10px] bg-white text-[#0F1014] text-[24px] font-bold text-left border-0 cursor-pointer hover:bg-[#00C060]"
              >
                删除此条观看记录
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllHistory();
                  onClose();
                }}
                className="w-full h-[62px] px-[24px] rounded-[10px] bg-[#262932] text-white text-[24px] font-medium text-left border-0 cursor-pointer hover:bg-white hover:text-[#0F1014]"
              >
                清空全部观看历史
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-[56px] px-[24px] rounded-[10px] bg-transparent text-[#A8ABB3] text-[22px] text-left border-0 cursor-pointer hover:text-white"
              >
                取消
              </button>
            </div>
          </div>
        )}

        {dialog.type === 'versionMatch' && media && (
          <div>
            <h3 className="text-[32px] font-bold text-white">选择资源站匹配版本</h3>
            <p className="mt-[8px] text-[21px] text-[#A8ABB3]">
              豆瓣条目「{media.title}」在多个资源站匹配到以下版本，选定后将缓存映射关系：
            </p>
            <div className="mt-[24px] space-y-[12px]">
              {(
                media.versions || [
                  {
                    vodId: 'ry-01',
                    title: `${media.title} (4K 臻彩)`,
                    year: media.year,
                    sourceName: '如意资源（主站）',
                    remarks: media.remarks,
                    matchScore: 98,
                  },
                  {
                    vodId: 'ry-02',
                    title: `${media.title} 国语中字`,
                    year: media.year,
                    sourceName: '如意资源（备用 1）',
                    remarks: 'HD 1080P',
                    matchScore: 90,
                  },
                ]
              ).map((ver, idx) => (
                <button
                  key={ver.vodId}
                  type="button"
                  onClick={() => {
                    onSelectVersion(ver.title);
                    onClose();
                  }}
                  className={`w-full p-[20px] rounded-[10px] flex items-center justify-between text-left border-0 cursor-pointer tv-transition ${
                    idx === 0
                      ? 'bg-white text-[#0F1014]'
                      : 'bg-[#262932] text-white hover:bg-white hover:text-[#0F1014]'
                  }`}
                >
                  <div>
                    <div className="text-[24px] font-bold">{ver.title}</div>
                    <div className="mt-[4px] text-[20px] opacity-75">
                      {ver.sourceName} · {ver.year} · {ver.remarks}
                    </div>
                  </div>
                  <div
                    className={`text-[22px] font-bold tabular-nums ${
                      idx === 0 ? 'text-[#00C060]' : 'text-[#00C060]'
                    }`}
                  >
                    匹配度 {ver.matchScore}%
                  </div>
                </button>
              ))}
            </div>
            <div className="mt-[24px] flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="h-[52px] px-[28px] rounded-[8px] bg-[#262932] text-[#A8ABB3] text-[22px] border-0 cursor-pointer hover:text-white"
              >
                关闭
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface VirtualRemoteProps {
  onSendKey: (key: string) => void;
  onShortcutSearch: () => void;
  onShortcutHistory: () => void;
}

export const VirtualRemoteWidget: React.FC<VirtualRemoteProps> = ({
  onSendKey,
  onShortcutSearch,
  onShortcutHistory,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="h-10 px-4 rounded-lg bg-[#1C1E24]/95 border border-white/15 text-xs font-medium text-[#A8ABB3] hover:text-white hover:border-white/35 flex items-center gap-2 cursor-pointer transition-colors"
        >
          <Gamepad2 size={16} className="text-[#00C060]" />
          <span>遥控器模拟 / 键盘操作</span>
        </button>
      ) : (
        <div className="w-[228px] p-4 rounded-2xl bg-[#14161B]/96 border border-white/15 text-white">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-[#A8ABB3]">LG 遥控器模拟</span>
            <button
              type="button"
              aria-label="收起遥控器"
              onClick={() => setOpen(false)}
              className="w-6 h-6 rounded-md bg-white/10 text-[#A8ABB3] hover:text-white flex items-center justify-center border-0 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>

          {/* D-Pad */}
          <div className="grid grid-cols-3 gap-1.5 w-[156px] mx-auto my-2">
            <div />
            <button
              type="button"
              onClick={() => onSendKey('ArrowUp')}
              className="h-11 rounded-lg bg-[#262932] hover:bg-white hover:text-[#0F1014] flex items-center justify-center border-0 cursor-pointer"
            >
              <ChevronUp size={20} />
            </button>
            <div />

            <button
              type="button"
              onClick={() => onSendKey('ArrowLeft')}
              className="h-11 rounded-lg bg-[#262932] hover:bg-white hover:text-[#0F1014] flex items-center justify-center border-0 cursor-pointer"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              type="button"
              onClick={() => onSendKey('Enter')}
              className="h-11 rounded-lg bg-[#00C060] text-[#0F1014] font-bold text-sm hover:bg-white flex items-center justify-center border-0 cursor-pointer"
            >
              OK
            </button>
            <button
              type="button"
              onClick={() => onSendKey('ArrowRight')}
              className="h-11 rounded-lg bg-[#262932] hover:bg-white hover:text-[#0F1014] flex items-center justify-center border-0 cursor-pointer"
            >
              <ChevronRight size={20} />
            </button>

            <div />
            <button
              type="button"
              onClick={() => onSendKey('ArrowDown')}
              className="h-11 rounded-lg bg-[#262932] hover:bg-white hover:text-[#0F1014] flex items-center justify-center border-0 cursor-pointer"
            >
              <ChevronDown size={20} />
            </button>
            <div />
          </div>

          {/* Back + Color Shortcuts */}
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSendKey('Escape')}
              className="flex-1 h-9 rounded-lg bg-[#262932] hover:bg-white hover:text-[#0F1014] text-xs font-medium flex items-center justify-center gap-1 border-0 cursor-pointer"
            >
              <RotateCcw size={13} /> 返回 (Esc)
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onShortcutSearch}
              className="h-8 rounded-md bg-red-500/20 text-red-300 hover:bg-red-500 hover:text-white text-xs font-medium border-0 cursor-pointer"
            >
              红键 · 搜索
            </button>
            <button
              type="button"
              onClick={onShortcutHistory}
              className="h-8 rounded-md bg-[#00C060]/20 text-[#00C060] hover:bg-[#00C060] hover:text-[#0F1014] text-xs font-medium border-0 cursor-pointer"
            >
              绿键 · 历史
            </button>
          </div>

          <div className="mt-3 pt-2.5 border-t border-white/10 text-[11px] text-[#6B6F78] leading-snug">
            支持鼠标直接点击，或用键盘方向键 + 回车 + Esc 全程遥控浏览
          </div>
        </div>
      )}
    </div>
  );
};
