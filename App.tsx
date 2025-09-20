import React, { useState, useCallback, useMemo } from 'react';
import YouTubePreview from './components/YouTubePreview';
import { 
    ScissorsIcon, WandIcon, LightBulbIcon, RocketIcon, AnalyzeIcon, RewriteIcon,
    FlipIcon, ZoomIcon, CropIcon, SaveIcon,
    BrightnessIcon, ContrastIcon, SaturationIcon, SepiaIcon, GrayscaleIcon, ColorTemperatureIcon,
    OldFilmIcon, BlurIcon, PixelateIcon, GrainIcon, WatermarkIcon, OverlayIcon, PictureInPictureIcon
} from './components/Icons';
import { generateCopyrightTips, extractVideoIdeas, generateViralPlan, rewriteVideoContent } from './services/geminiService';
import type { VideoSegment, ViralPlan } from './types';
import { GeminiAction } from './types';

const getYouTubeId = (url: string): string | null => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
};

const GeminiResultCard: React.FC<{ title: string; children: React.ReactNode; icon: React.ReactNode }> = ({ title, children, icon }) => (
    <div className="bg-gray-800 rounded-lg p-4 mt-4 border border-gray-700 shadow-md">
        <h3 className="text-lg font-semibold text-gemini-blue flex items-center mb-2">
            {icon}
            <span className="ml-2">{title}</span>
        </h3>
        <div className="text-gray-300 whitespace-pre-wrap font-mono text-sm leading-relaxed">{children}</div>
    </div>
);

type EditTab = 'basic' | 'color' | 'effects' | 'overlays';

const App: React.FC = () => {
    // API Key State
    const [apiKey, setApiKey] = useState<string>('');
    const [apiKeyInput, setApiKeyInput] = useState<string>('');
    const [apiKeyError, setApiKeyError] = useState<string>('');
    
    // URL and Splitting State
    const [youtubeUrl, setYoutubeUrl] = useState<string>('');
    const [videoId, setVideoId] = useState<string | null>(null);
    const [numSegments, setNumSegments] = useState<number>(2);
    const [segments, setSegments] = useState<VideoSegment[]>([]);
    const [isSplitting, setIsSplitting] = useState<boolean>(false);
    const [splitMessage, setSplitMessage] = useState<string>('');

    // Gemini and Content State
    const [youtubeContent, setYoutubeContent] = useState<string>('');
    const [isFetchingContent, setIsFetchingContent] = useState<boolean>(false);
    const [contentMessage, setContentMessage] = useState<string>('');
    const [loadingAction, setLoadingAction] = useState<GeminiAction | null>(null);
    const [error, setError] = useState<string>('');
    const [copyrightTips, setCopyrightTips] = useState<string>('');
    const [videoIdeas, setVideoIdeas] = useState<string>('');
    const [viralPlan, setViralPlan] = useState<ViralPlan | null>(null);
    const [rewrittenContent, setRewrittenContent] = useState<string>('');

    // Editing State
    const [selectedSegmentId, setSelectedSegmentId] = useState<number | null>(null);
    const [activeEditTab, setActiveEditTab] = useState<EditTab>('basic');
    const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false);
    const [editSaveMessage, setEditSaveMessage] = useState<string>('');

    // Basic Edits
    const [editZoom, setEditZoom] = useState<number>(0);
    const [editCrop, setEditCrop] = useState<number>(0);
    const [editIsFlipped, setEditIsFlipped] = useState<boolean>(false);

    // Color Edits
    const [editBrightness, setEditBrightness] = useState<number>(0);
    const [editContrast, setEditContrast] = useState<number>(0);
    const [editSaturation, setEditSaturation] = useState<number>(0);
    const [editSepia, setEditSepia] = useState<number>(0);
    const [editGrayscale, setEditGrayscale] = useState<number>(0);
    const [editColorTone, setEditColorTone] = useState<number>(0);

    // Effects Edits
    const [editOldFilm, setEditOldFilm] = useState<boolean>(false);
    const [editBlur, setEditBlur] = useState<number>(0);
    const [editPixelate, setEditPixelate] = useState<number>(0);
    const [editGrain, setEditGrain] = useState<number>(0);

    // Overlay Edits
    const [logoFile, setLogoFile] = useState<string>('');
    const [overlayFile, setOverlayFile] = useState<string>('');
    const [pipFile, setPipFile] = useState<string>('');
    
    const handleApiKeySubmit = () => {
        if (apiKeyInput.trim().startsWith('AIzaSy') && apiKeyInput.trim().length > 30) {
            setApiKey(apiKeyInput.trim());
            setApiKeyError('');
        } else {
            setApiKeyError('API Key không hợp lệ. Vui lòng kiểm tra lại.');
        }
    };

    const resetEditState = () => {
        setEditZoom(0); setEditCrop(0); setEditIsFlipped(false);
        setEditBrightness(0); setEditContrast(0); setEditSaturation(0);
        setEditSepia(0); setEditGrayscale(0); setEditColorTone(0);
        setEditOldFilm(false); setEditBlur(0); setEditPixelate(0); setEditGrain(0);
        setLogoFile(''); setOverlayFile(''); setPipFile('');
        setEditSaveMessage('');
    };

    const handleSelectSegment = (id: number) => {
        setSelectedSegmentId(id);
        resetEditState();
        setActiveEditTab('basic');
    };

    const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const url = e.target.value;
        setYoutubeUrl(url);
        const id = getYouTubeId(url);
        setVideoId(id);
        setSegments([]); setSplitMessage(''); setYoutubeContent('');
        setContentMessage(''); setCopyrightTips(''); setVideoIdeas('');
        setViralPlan(null); setSelectedSegmentId(null); setRewrittenContent('');
    };

    const handleSplitVideo = () => {
        if (!videoId) return;
        setIsSplitting(true); setSplitMessage(''); setSegments([]);
        setTimeout(() => {
            const newSegments = Array.from({ length: numSegments }, (_, i) => ({ id: i + 1, title: `Phần ${i + 1}` }));
            setSegments(newSegments);
            setSplitMessage(`(Mô phỏng) Đã tải video, cắt thành ${numSegments} phần và lưu vào 'output_video'.`);
            setIsSplitting(false);
            setSelectedSegmentId(null);
        }, 2000);
    };

    const handleFetchContent = () => {
        if (!videoId) return;
        setIsFetchingContent(true); setContentMessage(''); setYoutubeContent('');
        setTimeout(() => {
            setYoutubeContent("(Mô phỏng) Đây là transcript và mô tả chi tiết nội dung của video YouTube...");
            setContentMessage("Đã tải và phân tích xong nội dung video!");
            setIsFetchingContent(false);
        }, 2000);
    };
    
    const handleGeminiAction = useCallback(async (action: GeminiAction) => {
        if (!youtubeContent) {
            setError('Vui lòng tải nội dung video trước.'); return;
        }
        if (!apiKey) {
            setError('Vui lòng cung cấp API Key.'); return;
        }
        setError(''); setLoadingAction(action);
        try {
            switch (action) {
                case GeminiAction.COPYRIGHT: setCopyrightTips(await generateCopyrightTips(apiKey, youtubeContent)); break;
                case GeminiAction.IDEAS: setVideoIdeas(await extractVideoIdeas(apiKey, youtubeContent)); break;
                case GeminiAction.VIRAL_PLAN: setViralPlan(await generateViralPlan(apiKey, youtubeContent)); break;
                case GeminiAction.REWRITE: setRewrittenContent(await rewriteVideoContent(apiKey, youtubeContent)); break;
            }
        } catch (e) {
            setError('Đã xảy ra lỗi khi kết nối với Gemini.'); console.error(e);
        } finally {
            setLoadingAction(null);
        }
    }, [youtubeContent, apiKey]);
    
    const handleSaveEdits = () => {
        if(selectedSegmentId === null) return;
        setIsSavingEdit(true); setEditSaveMessage('');
        setTimeout(() => {
            const segmentName = segments.find(s => s.id === selectedSegmentId)?.title || '';
            setEditSaveMessage(`(Mô phỏng) Đã áp dụng các thay đổi và lưu video '${segmentName}_edited'.`);
            setIsSavingEdit(false);
        }, 2000);
    };

    const downloadTxtFile = (content: string, filename: string) => {
        if (!content) return;
        const element = document.createElement("a");
        const file = new Blob([content], { type: 'text/plain;charset=utf-8' });
        element.href = URL.createObjectURL(file);
        element.download = filename;
        document.body.appendChild(element); element.click(); document.body.removeChild(element);
    };
    
    const isGeminiDisabled = useMemo(() => !youtubeContent.trim() || loadingAction !== null, [youtubeContent, loadingAction]);
    
    const renderEditControl = (icon: React.ReactNode, label: string, control: React.ReactNode) => (
        <div className="flex items-center gap-3 bg-gray-700 rounded-lg p-2.5">
            <div className="flex-shrink-0">{icon}</div>
            <label className="flex-1 text-sm font-medium text-gray-200">{label}</label>
            {control}
        </div>
    );
    const renderSlider = (value: number, setValue: (v: number) => void, min = 0, max = 100) => (
        <div className="flex items-center gap-2 w-1/2">
            <input type="range" min={min} max={max} value={value} onChange={e => setValue(parseInt(e.target.value, 10))} className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer range-thumb-gemini-blue"/>
            <span className="text-xs font-mono bg-gray-800 px-2 py-0.5 rounded">{value}</span>
        </div>
    );
    const renderFileInput = (label: string, value: string, setValue: (v: string)) => (
        <div className="flex items-center gap-3 bg-gray-700 rounded-lg p-2.5">
            <div className="flex-shrink-0"><WatermarkIcon className="w-5 h-5"/></div>
            <label className="flex-1 text-sm font-medium text-gray-200">{label}</label>
            <div className="w-1/2">
                <input id={label} type="file" onChange={e => setValue(e.target.files?.[0]?.name || '')} className="hidden"/>
                <label htmlFor={label} className="text-xs text-center cursor-pointer bg-gray-600 hover:bg-gray-500 text-white truncate px-3 py-1 rounded-md w-full block">{value || 'Chọn file...'}</label>
            </div>
        </div>
    );

    if (!apiKey) {
        return (
            <div className="min-h-screen bg-gray-900 text-gray-100 flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-gray-800 p-8 rounded-lg border border-gray-700 shadow-2xl">
                    <h1 className="text-2xl font-bold text-center text-transparent bg-clip-text bg-gradient-to-r from-gemini-blue via-gemini-green to-gemini-yellow mb-2">
                        Chào mừng bạn!
                    </h1>
                    <p className="text-gray-400 text-center mb-6">Để sử dụng công cụ, vui lòng cung cấp API Key của Google Gemini.</p>
                    <div className="flex flex-col gap-4">
                         <input
                            type="password"
                            value={apiKeyInput}
                            onChange={(e) => setApiKeyInput(e.target.value)}
                            placeholder="Dán API Key của bạn vào đây"
                            className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-gemini-blue focus:outline-none transition"
                        />
                        <button
                            onClick={handleApiKeySubmit}
                            className="w-full bg-gemini-blue hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-md transition duration-300"
                        >
                            Bắt đầu sử dụng
                        </button>
                        {apiKeyError && <p className="text-red-400 text-sm text-center mt-2">{apiKeyError}</p>}
                    </div>
                     <p className="text-xs text-gray-500 mt-6 text-center">
                        Bạn có thể lấy API Key tại <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="text-gemini-blue hover:underline">Google AI Studio</a>.
                        Key của bạn sẽ được lưu tạm thời trên trình duyệt và không được chia sẻ đi đâu.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 p-4 sm:p-6 lg:p-8">
            <header className="text-center mb-8">
                <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-gemini-blue via-gemini-green to-gemini-yellow">
                    YouTube Video Reimagined Toolkit
                </h1>
                <p className="text-gray-400 mt-2">Phân tích và biến đổi video YouTube với sức mạnh của Gemini</p>
            </header>

            <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Controls */}
                <div className="lg:col-span-2 flex flex-col gap-6">
                    {/* Section 1: Load & Cut */}
                    <div className="bg-gray-800 p-5 rounded-lg border border-gray-700">
                        <h2 className="text-xl font-semibold mb-3">1. Tải và Cắt Video</h2>
                        <input type="text" value={youtubeUrl} onChange={handleUrlChange} placeholder="Dán link YouTube vào đây..." className="w-full bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-gemini-blue focus:outline-none transition"/>
                        <div className="flex items-center gap-4 mt-4">
                            <label htmlFor="segments" className="text-sm font-medium text-gray-300">Chia thành</label>
                            <input id="segments" type="number" min="2" max="10" value={numSegments} onChange={(e) => setNumSegments(parseInt(e.target.value, 10))} className="w-20 bg-gray-700 border border-gray-600 rounded-md px-3 py-2 text-white focus:ring-2 focus:ring-gemini-blue focus:outline-none"/>
                            <span className="text-sm text-gray-300">phần</span>
                            <button onClick={handleSplitVideo} disabled={!videoId || isSplitting} className="flex-grow flex items-center justify-center gap-2 bg-gemini-blue hover:bg-blue-600 disabled:bg-gray-600 text-white font-bold py-2 px-4 rounded-md transition duration-300">
                                {isSplitting ? <div className="spinner-sm"></div> : <ScissorsIcon className="w-5 h-5" />}
                                <span>{isSplitting ? 'Đang xử lý...' : 'Cắt Video'}</span>
                            </button>
                        </div>
                        {splitMessage && <p className="text-sm text-green-400 mt-3">{splitMessage}</p>}
                    </div>

                    {/* Section 2: Analyze & Create */}
                    <div className="bg-gray-800 p-5 rounded-lg border border-gray-700">
                        <h2 className="text-xl font-semibold mb-3">2. Phân tích & Sáng tạo với Gemini</h2>
                        <button onClick={handleFetchContent} disabled={!videoId || isFetchingContent || !!youtubeContent} className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-600 text-white font-bold py-2.5 px-4 rounded-md transition duration-300 mb-3">
                            {isFetchingContent ? <div className="spinner-sm"></div> : <AnalyzeIcon className="w-5 h-5" />}
                            <span>{isFetchingContent ? 'Đang tải...' : 'Tải & Phân tích Nội dung'}</span>
                        </button>
                        {contentMessage && <p className="text-sm text-green-400 mb-3 text-center">{contentMessage}</p>}
                        {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            <button onClick={() => handleGeminiAction(GeminiAction.COPYRIGHT)} disabled={isGeminiDisabled} className="gemini-button bg-gemini-yellow/20 hover:bg-gemini-yellow/40 text-gemini-yellow">
                                {loadingAction === GeminiAction.COPYRIGHT ? <div className="spinner"></div> : <WandIcon className="w-5 h-5"/>} Mẹo bản quyền
                            </button>
                            <button onClick={() => handleGeminiAction(GeminiAction.IDEAS)} disabled={isGeminiDisabled} className="gemini-button bg-gemini-green/20 hover:bg-gemini-green/40 text-gemini-green">
                                {loadingAction === GeminiAction.IDEAS ? <div className="spinner"></div> : <LightBulbIcon className="w-5 h-5"/>} Trích xuất ý tưởng
                            </button>
                             <button onClick={() => handleGeminiAction(GeminiAction.REWRITE)} disabled={isGeminiDisabled} className="gemini-button bg-gemini-blue/20 hover:bg-gemini-blue/40 text-gemini-blue">
                                {loadingAction === GeminiAction.REWRITE ? <div className="spinner"></div> : <RewriteIcon className="w-5 h-5"/>} Làm lại Nội dung
                            </button>
                            <button onClick={() => handleGeminiAction(GeminiAction.VIRAL_PLAN)} disabled={isGeminiDisabled} className="gemini-button bg-gemini-red/20 hover:bg-gemini-red/40 text-gemini-red">
                                {loadingAction === GeminiAction.VIRAL_PLAN ? <div className="spinner"></div> : <RocketIcon className="w-5 h-5"/>} Kế hoạch triệu View
                            </button>
                        </div>
                    </div>

                    {/* Section 3: Video Editor */}
                    <div className={`bg-gray-800 p-5 rounded-lg border border-gray-700 transition-opacity ${segments.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}>
                        <h2 className={`text-xl font-semibold mb-3 ${segments.length === 0 ? 'text-gray-500' : ''}`}>3. Công cụ chỉnh sửa video</h2>
                        <div className={segments.length === 0 ? 'pointer-events-none' : ''}>
                             <label className="block text-sm font-medium text-gray-300 mb-2">Chọn video đã cắt:</label>
                             <div className="flex flex-wrap gap-3 mb-4">
                                {segments.map(segment => (
                                    <div key={segment.id}><input type="radio" id={`segment-${segment.id}`} name="segment" value={segment.id} checked={selectedSegmentId === segment.id} onChange={() => handleSelectSegment(segment.id)} className="hidden peer"/><label htmlFor={`segment-${segment.id}`} className="inline-block text-sm font-semibold text-white bg-gray-700 peer-checked:bg-gemini-blue border border-gray-600 peer-checked:border-gemini-blue rounded-lg px-4 py-2 cursor-pointer transition-colors">{segment.title}</label></div>
                                ))}
                             </div>
                            
                            <div className={`transition-opacity ${selectedSegmentId === null ? 'opacity-50 pointer-events-none' : ''}`}>
                                <div className="border-b border-gray-600 mb-4">
                                    <nav className="flex -mb-px space-x-6">
                                        {(['basic', 'color', 'effects', 'overlays'] as EditTab[]).map(tab => (
                                            <button key={tab} onClick={() => setActiveEditTab(tab)} className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${activeEditTab === tab ? 'border-gemini-blue text-gemini-blue' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>
                                                {tab === 'basic' && 'Cơ bản'} {tab === 'color' && 'Màu sắc'} {tab === 'effects' && 'Hiệu ứng'} {tab === 'overlays' && 'Lớp phủ'}
                                            </button>
                                        ))}
                                    </nav>
                                </div>

                                <div className="space-y-4">
                                    {activeEditTab === 'basic' && <>
                                        {renderEditControl(<FlipIcon className="w-5 h-5"/>, "Lật ngang", <input type="checkbox" checked={editIsFlipped} onChange={e => setEditIsFlipped(e.target.checked)} className="w-5 h-5 text-gemini-blue bg-gray-600 border-gray-500 rounded focus:ring-gemini-blue"/>)}
                                        {renderEditControl(<ZoomIcon className="w-5 h-5"/>, "Zoom", renderSlider(editZoom, setEditZoom))}
                                        {renderEditControl(<CropIcon className="w-5 h-5"/>, "Crop", renderSlider(editCrop, setEditCrop))}
                                    </>}
                                    {activeEditTab === 'color' && <>
                                        {renderEditControl(<BrightnessIcon className="w-5 h-5"/>, "Độ sáng", renderSlider(editBrightness, setEditBrightness))}
                                        {renderEditControl(<ContrastIcon className="w-5 h-5"/>, "Tương phản", renderSlider(editContrast, setEditContrast))}
                                        {renderEditControl(<SaturationIcon className="w-5 h-5"/>, "Độ bão hòa", renderSlider(editSaturation, setEditSaturation))}
                                        {renderEditControl(<SepiaIcon className="w-5 h-5"/>, "Tông Nâu đỏ", renderSlider(editSepia, setEditSepia))}
                                        {renderEditControl(<GrayscaleIcon className="w-5 h-5"/>, "Đen trắng", renderSlider(editGrayscale, setEditGrayscale))}
                                        {renderEditControl(<ColorTemperatureIcon className="w-5 h-5"/>, "Tông màu", renderSlider(editColorTone, setEditColorTone, -100, 100))}
                                    </>}
                                    {activeEditTab === 'effects' && <>
                                        {renderEditControl(<OldFilmIcon className="w-5 h-5"/>, "Hiệu ứng phim cũ", <input type="checkbox" checked={editOldFilm} onChange={e => setEditOldFilm(e.target.checked)} className="w-5 h-5 text-gemini-blue bg-gray-600 border-gray-500 rounded focus:ring-gemini-blue"/>)}
                                        {renderEditControl(<BlurIcon className="w-5 h-5"/>, "Làm mờ", renderSlider(editBlur, setEditBlur))}
                                        {renderEditControl(<PixelateIcon className="w-5 h-5"/>, "Pixel hóa", renderSlider(editPixelate, setEditPixelate))}
                                        {renderEditControl(<GrainIcon className="w-5 h-5"/>, "Hiệu ứng nhiễu", renderSlider(editGrain, setEditGrain))}
                                    </>}
                                    {activeEditTab === 'overlays' && <>
                                        {renderFileInput("Logo & Watermark", logoFile, setLogoFile)}
                                        {renderFileInput("Lớp phủ đồ họa", overlayFile, setOverlayFile)}
                                        {renderFileInput("Hình trong hình (PiP)", pipFile, setPipFile)}
                                    </>}
                                </div>

                                <button onClick={handleSaveEdits} disabled={isSavingEdit} className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white font-bold py-2.5 px-4 rounded-md transition duration-300 mt-6">
                                    {isSavingEdit ? <div className="spinner-sm"></div> : <SaveIcon className="w-5 h-5" />}
                                    <span>{isSavingEdit ? 'Đang lưu...' : 'Áp dụng & Lưu Video'}</span>
                                </button>
                                {editSaveMessage && <p className="text-sm text-green-400 mt-3 text-center">{editSaveMessage}</p>}
                            </div>
                        </div>
                    </div>

                    {/* Gemini Results */}
                    <div className="flex-grow">
                        {copyrightTips && <GeminiResultCard title="Mẹo Chỉnh sửa An toàn" icon={<WandIcon className="w-6 h-6"/>}>{copyrightTips}</GeminiResultCard>}
                        {videoIdeas && (
                            <div className="bg-gray-800 rounded-lg p-4 mt-4 border border-gray-700 shadow-md">
                                <h3 className="text-lg font-semibold text-gemini-green flex items-center mb-2"><LightBulbIcon className="w-6 h-6"/><span className="ml-2">Nội dung chính & Ý tưởng</span></h3>
                                <p className="text-gray-300 whitespace-pre-wrap font-mono text-sm leading-relaxed">{videoIdeas}</p>
                                <button onClick={() => downloadTxtFile(videoIdeas, 'video_ideas.txt')} className="mt-4 bg-gemini-green hover:bg-green-600 text-white font-bold py-2 px-4 rounded-md transition duration-300 text-sm">Tải file .txt</button>
                            </div>
                        )}
                         {rewrittenContent && (
                            <div className="bg-gray-800 rounded-lg p-4 mt-4 border border-gray-700 shadow-md">
                                <h3 className="text-lg font-semibold text-gemini-blue flex items-center mb-2"><RewriteIcon className="w-6 h-6"/><span className="ml-2">Nội dung Viết lại (AI)</span></h3>
                                <p className="text-gray-300 whitespace-pre-wrap font-mono text-sm leading-relaxed">{rewrittenContent}</p>
                                <button onClick={() => downloadTxtFile(rewrittenContent, 'rewritten_content.txt')} className="mt-4 bg-gemini-blue hover:bg-blue-600 text-white font-bold py-2 px-4 rounded-md transition duration-300 text-sm">Tải file .txt</button>
                            </div>
                        )}
                        {viralPlan && viralPlan.title !== "Lỗi" && (
                            <GeminiResultCard title="Kế hoạch Video Triệu View" icon={<RocketIcon className="w-6 h-6"/>}>
                                <strong className="text-gemini-red">Tiêu đề:</strong> {viralPlan.title}
                                \n\n<strong className="text-gemini-red">Hook (3-5 giây đầu):</strong> {viralPlan.hook}
                                \n\n<strong className="text-gemini-red">Dàn ý nội dung:</strong>\n{viralPlan.content}
                            </GeminiResultCard>
                        )}
                    </div>
                </div>

                {/* Right Column: Previews */}
                <div className="flex flex-col gap-6">
                    <div className="bg-gray-800 p-3 rounded-lg border border-gray-700 sticky top-8">
                        <h2 className="text-xl font-semibold mb-3 px-2">Xem trước</h2>
                        {videoId ? <YouTubePreview videoId={videoId} /> : (
                            <div className="aspect-w-16 aspect-h-9 w-full bg-gray-700 rounded-lg flex items-center justify-center"><p className="text-gray-400">Xem trước video sẽ hiện ở đây</p></div>
                        )}
                        {segments.length > 0 && (
                             <div className="mt-4">
                                <h3 className="text-lg font-semibold mb-2 px-2">Các phần đã cắt</h3>
                                <div className="grid grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-2">
                                    {segments.map(segment => (
                                        <div key={segment.id} className="bg-gray-700 rounded-md p-3 text-center">
                                            <div className="aspect-w-16 aspect-h-9 bg-gray-600 rounded flex items-center justify-center mb-2"><ScissorsIcon className="w-8 h-8 text-gray-400" /></div>
                                            <p className="text-sm font-medium">{segment.title}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </main>
            <style>{`
                .gemini-button { display: flex; align-items: center; justify-content: center; gap: 0.5rem; font-weight: 600; padding: 0.5rem 0.75rem; border-radius: 0.375rem; transition: background-color 0.3s; border: 1px solid currentColor; }
                .gemini-button:disabled { opacity: 0.5; cursor: not-allowed; }
                .spinner { width: 1.25rem; height: 1.25rem; border: 2px solid currentColor; border-top-color: transparent; border-radius: 50%; animation: spin 1s linear infinite; }
                .spinner-sm { width: 1.25rem; height: 1.25rem; border: 2px solid #FFF; border-top-color: transparent; border-radius: 50%; animation: spin 1s linear infinite; }
                @keyframes spin { to { transform: rotate(360deg); } }
                .range-thumb-gemini-blue::-webkit-slider-thumb { background-color: #4285F4; }
                .range-thumb-gemini-blue::-moz-range-thumb { background-color: #4285F4; }
            `}</style>
        </div>
    );
};

export default App;