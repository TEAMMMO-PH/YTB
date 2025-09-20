import { GoogleGenAI, Type } from "@google/genai";
import type { ViralPlan } from '../types';

// Helper function to get the AI instance on demand
const getAi = (apiKey: string) => {
  if (!apiKey) {
    throw new Error("API_KEY is missing.");
  }
  return new GoogleGenAI({ apiKey });
};

const model = 'gemini-2.5-flash';

export const generateCopyrightTips = async (apiKey: string, videoContent: string): Promise<string> => {
  const prompt = `Phân tích nội dung/transcript của video sau: "${videoContent}". Dựa vào đó, hãy tạo một danh sách các chiến lược sáng tạo và chi tiết để chỉnh sửa lại video nhằm tránh bị phát hiện bản quyền trên YouTube. Bao gồm các kỹ thuật cụ thể về hình ảnh (thay đổi góc quay, lật hình, zoom, thay đổi màu sắc, thêm lớp phủ) và âm thanh (thay đổi tốc độ, pitch, sử dụng nhạc nền không bản quyền). Trình bày dưới dạng một danh sách các mẹo có thể thực hiện được.`;
  
  try {
    const ai = getAi(apiKey);
    const response = await ai.models.generateContent({
        model,
        contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error generating copyright tips:", error);
    return "Đã xảy ra lỗi khi tạo mẹo bản quyền. Vui lòng thử lại.";
  }
};

export const extractVideoIdeas = async (apiKey: string, videoContent: string): Promise<string> => {
  const prompt = `Phân tích sâu nội dung/transcript của video sau: "${videoContent}". Trích xuất các ý tưởng chính, thông điệp cốt lõi, những điểm dữ liệu quan trọng, và các câu nói "đắt giá". Chuyển đổi chúng thành một bản tóm tắt súc tích, có cấu trúc rõ ràng, phù hợp để lưu trữ và tham khảo sau này. Định dạng đầu ra để dễ dàng lưu vào file .txt.`;
  
  try {
    const ai = getAi(apiKey);
    const response = await ai.models.generateContent({
        model,
        contents: prompt,
    });
    return response.text;
  } catch (error) {
    console.error("Error extracting video ideas:", error);
    return "Đã xảy ra lỗi khi trích xuất ý tưởng video. Vui lòng thử lại.";
  }
};

export const generateViralPlan = async (apiKey: string, videoContent: string): Promise<ViralPlan> => {
    const prompt = `Với vai trò là một chuyên gia sáng tạo nội dung và marketing viral trên YouTube/TikTok, hãy phân tích nội dung video sau: "${videoContent}". Từ đó, hãy xây dựng một kế hoạch toàn diện để biến nó thành một video triệu view. Kế hoạch phải bao gồm: 
    1. Một vài lựa chọn tiêu đề video "giật gân", gây tò mò. 
    2. Một "hook" (mồi câu) cực mạnh, giữ chân người xem trong 3-5 giây đầu tiên. 
    3. Một kịch bản/dàn ý nội dung được tái cấu trúc lại cho hấp dẫn, có điểm nhấn và cao trào.`;

    try {
        const ai = getAi(apiKey);
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        title: {
                            type: Type.STRING,
                            description: "Tiêu đề video giật gân, cuốn hút và tối ưu cho SEO.",
                        },
                        hook: {
                            type: Type.STRING,
                            description: "Câu hook mạnh mẽ, gây sốc hoặc tò mò cho 3-5 giây đầu tiên.",
                        },
                        content: {
                            type: Type.STRING,
                            description: "Dàn ý/kịch bản nội dung chi tiết, được tái cấu trúc để tăng tính hấp dẫn.",
                        },
                    },
                    required: ["title", "hook", "content"],
                },
            },
        });

        const jsonString = response.text.trim();
        const parsedJson = JSON.parse(jsonString);
        return parsedJson as ViralPlan;
    } catch (error) {
        console.error("Error generating viral plan:", error);
        return {
            title: "Lỗi",
            hook: "Không thể tạo hook",
            content: "Đã xảy ra lỗi khi tạo kế hoạch viral. Vui lòng kiểm tra lại nội dung video và thử lại.",
        };
    }
};

export const rewriteVideoContent = async (apiKey: string, videoContent: string): Promise<string> => {
    const prompt = `Bạn là một chuyên gia sáng tạo nội dung song ngữ Việt-Anh. Dựa trên transcript của video gốc sau đây, hãy thực hiện 2 yêu cầu:
1.  **Viết lại nội dung (Tiếng Việt):** Viết lại toàn bộ nội dung thành một kịch bản mới bằng Tiếng Việt. Kịch bản này phải giữ lại ý tưởng và thông điệp cốt lõi nhưng sử dụng văn phong, từ ngữ, và cấu trúc câu hoàn toàn mới để tạo ra một tác phẩm độc đáo, hấp dẫn và tránh mọi vấn đề về trùng lặp nội dung.
2.  **Dịch sang Tiếng Anh:** Dịch chính xác kịch bản mới mà bạn vừa tạo ở trên sang Tiếng Anh.

Trình bày kết quả rõ ràng với hai phần: "--- KỊCH BẢN VIẾT LẠI (TIẾNG VIỆT) ---" và "--- ENGLISH TRANSLATION ---".

Đây là transcript gốc: "${videoContent}"`;

    try {
        const ai = getAi(apiKey);
        const response = await ai.models.generateContent({
            model,
            contents: prompt,
        });
        return response.text;
    } catch (error) {
        console.error("Error rewriting video content:", error);
        return "Đã xảy ra lỗi khi viết lại nội dung. Vui lòng thử lại.";
    }
};