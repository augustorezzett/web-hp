import React from 'react';

const SkeletonCard = () => (
  <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100 animate-pulse">

    <div className="bg-slate-200 aspect-video rounded-2xl mb-6"></div>
    

    <div className="space-y-3">
      <div className="h-5 bg-slate-200 rounded-full w-5/6"></div>
      <div className="h-5 bg-slate-200 rounded-full w-1/2"></div>
    </div>
    
 
    <div className="mt-6 space-y-2">
      <div className="h-3 bg-slate-100 rounded-full w-full"></div>
      <div className="h-3 bg-slate-100 rounded-full w-full"></div>
      <div className="h-3 bg-slate-100 rounded-full w-2/3"></div>
    </div>
    

    <div className="mt-8 pt-4 border-t border-slate-50 flex justify-between items-center">
      <div className="h-3 bg-slate-100 rounded-full w-20"></div>
      <div className="h-3 bg-slate-100 rounded-full w-12"></div>
    </div>
  </div>
);

export default SkeletonCard;