import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShieldCheck, Star, MapPin, Award, CheckCircle2, ArrowLeft } from 'lucide-react';
import api from '../services/api';
import Avatar from '../components/Avatar';
import { formatDistanceToNow } from 'date-fns';

export default function ProviderPublicProfilePage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/providers/${id}`)
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-center text-sm text-slate-500">
        Loading provider profile...
      </div>
    );
  }

  if (!data?.profile) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-center">
        <p className="font-display font-bold text-xl">Provider not found</p>
        <Link to="/providers" className="text-sm text-brand-600 hover:underline mt-2 inline-block">
          Back to directory
        </Link>
      </div>
    );
  }

  const { profile, reviews } = data;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link to="/providers" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-600">
        <ArrowLeft className="w-4 h-4" /> Back to Providers
      </Link>

      <div className="card-surface p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start justify-between">
        <div className="flex items-start gap-4">
          <Avatar src={profile.user?.avatar} name={profile.businessName} size="xl" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display font-extrabold text-2xl text-slate-900 dark:text-white">
                {profile.businessName}
              </h1>
              {profile.verificationStatus === 'verified' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <ShieldCheck className="w-4 h-4" /> BidNest Verified
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Managed by {profile.user?.name} •{' '}
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {(profile.serviceAreas || []).join(', ')}
              </span>
            </p>
            <div className="flex flex-wrap gap-4 mt-3 text-sm">
              <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {profile.ratingAvg ? profile.ratingAvg.toFixed(1) : 'New'} ({profile.ratingCount} reviews)
              </span>
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                {profile.completedJobs} completed jobs
              </span>
              <span className="text-slate-600 dark:text-slate-300 font-medium">
                {profile.yearsOfExperience} years experience
              </span>
            </div>
          </div>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold ${
            profile.isAvailable
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {profile.isAvailable ? 'Available for New Projects' : 'Currently Busy'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card-surface p-6 space-y-3">
            <h2 className="font-display font-bold text-lg">About the Provider</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {profile.bio || 'No bio provided yet.'}
            </p>
            <div className="pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Core Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {(profile.skills || []).map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1 rounded-xl text-xs font-semibold bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {profile.portfolioImages?.length > 0 && (
            <div className="card-surface p-6 space-y-3">
              <h2 className="font-display font-bold text-lg">Portfolio Showcase</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {profile.portfolioImages.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt={`Portfolio ${i + 1}`}
                    className="rounded-xl h-36 w-full object-cover border border-slate-200 dark:border-slate-700"
                  />
                ))}
              </div>
            </div>
          )}

          <div className="card-surface p-6 space-y-4">
            <h2 className="font-display font-bold text-lg">Customer Reviews ({reviews.length})</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews yet.</p>
            ) : (
              <div className="space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
                {reviews.map((r) => (
                  <div key={r._id} className="pt-4 first:pt-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <Avatar src={r.reviewer?.avatar} name={r.reviewer?.name} size="sm" />
                        <div>
                          <p className="text-sm font-semibold">{r.reviewer?.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {r.requirement?.title} •{' '}
                            {formatDistanceToNow(new Date(r.createdAt), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {r.rating}.0
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card-surface p-6 space-y-3">
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Award className="w-4 h-4 text-bid-500" /> Certifications
            </h2>
            {(profile.certifications || []).length === 0 ? (
              <p className="text-xs text-slate-500">None listed.</p>
            ) : (
              <ul className="space-y-2">
                {profile.certifications.map((c) => (
                  <li key={c} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    {c}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card-surface p-6 space-y-2">
            <h2 className="font-display font-bold text-base">Service Categories</h2>
            <div className="flex flex-wrap gap-2">
              {(profile.categories || []).map((c) => (
                <Link
                  key={c._id}
                  to={`/browse?category=${c._id}`}
                  className="px-3 py-1 rounded-xl text-xs font-medium bg-slate-100 dark:bg-slate-800 hover:bg-brand-50"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
