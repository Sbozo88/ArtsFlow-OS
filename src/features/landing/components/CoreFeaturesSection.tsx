import React from 'react';
import { Users, BookOpen, Music, Activity, Calendar, CreditCard } from 'lucide-react';
import { FadeIn } from './FadeIn';

export const CoreFeaturesSection: React.FC = () => {
  const features = [
    {
      title: "Learner Management",
      description: "Comprehensive profiles for every student. Track progress, medical notes, and enrollments effortlessly.",
      icon: <Users className="w-6 h-6 text-white" />,
      color: "from-blue-500 to-cyan-500"
    },
    {
      title: "Attendance & Teaching",
      description: "Mark registers in seconds. Real-time updates ensure you always know exactly who is in the building.",
      icon: <BookOpen className="w-6 h-6 text-white" />,
      color: "from-teal-500 to-emerald-500"
    },
    {
      title: "Music Operations",
      description: "Manage ensembles, instruments, repertoire, practice tracking and individual assessments.",
      icon: <Music className="w-6 h-6 text-white" />,
      color: "from-indigo-500 to-blue-500"
    },
    {
      title: "Dance Operations",
      description: "Manage classes, choreography, levels, rehearsal schedules and studio allocation.",
      icon: <Activity className="w-6 h-6 text-white" />,
      color: "from-rose-500 to-pink-500"
    },
    {
      title: "Events & Performances",
      description: "Coordinate showcases, track participants, manage parent ticketing and digital consent.",
      icon: <Calendar className="w-6 h-6 text-white" />,
      color: "from-amber-500 to-orange-500"
    },
    {
      title: "Finance & Parents",
      description: "Automate term billing, track outstanding balances, and keep guardians informed via a dedicated portal.",
      icon: <CreditCard className="w-6 h-6 text-white" />,
      color: "from-emerald-500 to-landing-accent-teal"
    }
  ];

  return (
    <section id="features" className="py-24 bg-landing-bg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <FadeIn>
            <h2 className="text-sm font-bold text-landing-accent-blue uppercase tracking-widest mb-3">Features</h2>
            <h3 className="text-4xl md:text-5xl font-display font-bold text-landing-text-primary tracking-tight mb-6">
              Everything you need<br />to run your arts programme.
            </h3>
            <p className="text-lg text-landing-text-secondary">
              One connected platform for teaching, administration, performances and families.
            </p>
          </FadeIn>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <FadeIn key={feature.title} delay={index * 100}>
              <div className="group bg-landing-surface p-8 rounded-[24px] border border-landing-border shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 relative overflow-hidden h-full flex flex-col">
                {/* Subtle dotted texture inside the card */}
                <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:16px_16px] opacity-30 group-hover:opacity-50 transition-opacity"></div>
                
                <div className={`relative z-10 w-14 h-14 rounded-full bg-gradient-to-br ${feature.color} flex items-center justify-center mb-6 shadow-md group-hover:scale-105 transition-transform duration-300`}>
                  {feature.icon}
                </div>
                
                <h4 className="relative z-10 text-xl font-bold text-landing-text-primary mb-3 group-hover:text-landing-accent-blue transition-colors">
                  {feature.title}
                </h4>
                
                <p className="relative z-10 text-landing-text-secondary leading-relaxed flex-1">
                  {feature.description}
                </p>
              </div>
            </FadeIn>
          ))}
        </div>
      </div>
    </section>
  );
};
