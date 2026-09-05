import React, { useEffect, useState, useRef } from 'react';
import { FadeIn } from './FadeIn';
import { Link } from 'react-router-dom';

const CountUp: React.FC<{ end: number; duration?: number; suffix?: string; prefix?: string }> = ({ end, duration = 2000, suffix = '', prefix = '' }) => {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          let startTimestamp: number;
          const step = (timestamp: number) => {
            if (!startTimestamp) startTimestamp = timestamp;
            const progress = Math.min((timestamp - startTimestamp) / duration, 1);
            // easeOutQuad
            const easeProgress = progress * (2 - progress);
            setCount(Math.floor(easeProgress * end));
            if (progress < 1) {
              window.requestAnimationFrame(step);
            } else {
              setCount(end);
            }
          };
          window.requestAnimationFrame(step);
        }
      },
      { threshold: 0.5 }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }
    return () => observer.disconnect();
  }, [end, duration, hasAnimated]);

  return <span ref={ref}>{prefix}{count}{suffix}</span>;
};

export const MetricsSection: React.FC = () => {
  return (
    <section className="py-24 bg-[#F7F8FA] border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col-reverse lg:flex-row gap-16 items-center">
          
          <div className="lg:w-1/2 grid grid-cols-2 gap-4 w-full">
            <FadeIn delay={100} className="bg-white p-8 rounded-[24px] border border-slate-200 shadow-sm flex flex-col justify-center items-center text-center">
              <div className="text-4xl md:text-5xl font-black text-slate-900 mb-2">
                <CountUp end={100} />
              </div>
              <div className="text-sm font-medium text-slate-500">Starter learner capacity</div>
            </FadeIn>
            
            <FadeIn delay={200} className="bg-white p-8 rounded-[24px] border border-slate-200 shadow-sm flex flex-col justify-center items-center text-center">
              <div className="text-4xl md:text-5xl font-black text-slate-900 mb-2">
                <CountUp end={500} />
              </div>
              <div className="text-sm font-medium text-slate-500">Professional learner capacity</div>
            </FadeIn>
            
            <FadeIn delay={300} className="bg-white p-8 rounded-[24px] border border-slate-200 shadow-sm flex flex-col justify-center items-center text-center">
              <div className="text-4xl md:text-5xl font-black text-slate-900 mb-2">
                <CountUp end={14} />
              </div>
              <div className="text-sm font-medium text-slate-500">Day Professional trial</div>
            </FadeIn>
            
            <FadeIn delay={400} className="bg-white p-8 rounded-[24px] border border-slate-200 shadow-sm flex flex-col justify-center items-center text-center">
              <div className="text-4xl md:text-5xl font-black text-blue-600 mb-2">
                <CountUp end={2} />
              </div>
              <div className="text-sm font-medium text-slate-500">Commercial plans</div>
            </FadeIn>
          </div>

          <div className="lg:w-1/2">
            <FadeIn>
              <h3 className="text-4xl md:text-5xl font-display font-bold text-slate-900 tracking-tight mb-6">
                Designed to grow<br />with your programme.
              </h3>
              <p className="text-lg text-slate-600 mb-10">
                Start small and expand your operations without changing systems.
              </p>
              <div className="flex gap-4">
                <Link to="/pricing" className="px-6 py-3 rounded-full text-base font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors">
                  View Pricing
                </Link>
                <Link to="/start-trial" className="px-6 py-3 rounded-full text-base font-semibold text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 transition-colors">
                  Start Free Trial
                </Link>
              </div>
            </FadeIn>
          </div>

        </div>
      </div>
    </section>
  );
};
