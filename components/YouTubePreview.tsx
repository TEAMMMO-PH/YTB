
import React from 'react';

interface YouTubePreviewProps {
  videoId: string;
}

const YouTubePreview: React.FC<YouTubePreviewProps> = ({ videoId }) => {
  return (
    <div className="aspect-w-16 aspect-h-9 w-full">
      <iframe
        src={`https://www.youtube.com/embed/${videoId}`}
        title="YouTube video player"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="w-full h-full rounded-lg shadow-lg"
      ></iframe>
    </div>
  );
};

export default YouTubePreview;
