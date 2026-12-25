import { useEffect, useRef } from 'react';
import { drawPosterToCanvas } from '../constants';
import type { QueuePost } from '../types';

interface PosterCanvasProps {
  post: QueuePost;
}

export default function PosterCanvas({ post }: PosterCanvasProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const aspect = post.visual?.aspect === '1:1' ? 2160 : 2700;

  useEffect(() => {
    if (ref.current) {
      drawPosterToCanvas(ref.current, post);
    }
  }, [post]);

  return <canvas ref={ref} data-card-canvas={post.id} width={2160} height={aspect} />;
}
