import React, { useState } from "react";

const isPdf = (e) => e.mimetype === "application/pdf" || /\.pdf($|\?)/i.test(e.url || "");

// Shows images as thumbnails (click to enlarge) and PDFs as links.
const EvidenceGallery = ({ evidence = [] }) => {
    const [preview, setPreview] = useState(null);

    if (!evidence.length) return <p className="text-sm text-gray-500">No evidence attached.</p>;

    return (
        <>
            <div className="flex flex-wrap gap-3">
                {evidence.map((e, i) => {
                    const url = e.url || e.secure_url;
                    return isPdf(e) ? (
                        <a
                            key={i}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="h-24 w-24 flex flex-col items-center justify-center rounded-xl border-2 border-gray-200 hover:border-indigo-500 bg-gray-50 text-xs text-gray-600 p-2 text-center"
                        >
                            <span className="text-3xl">📄</span>
                            <span className="truncate w-full">{e.name || "PDF"}</span>
                        </a>
                    ) : (
                        <button key={i} type="button" onClick={() => setPreview(url)} className="focus:outline-none">
                            <img
                                src={url}
                                alt={e.name || `Evidence ${i + 1}`}
                                className="h-24 w-24 object-cover rounded-xl border-2 border-gray-200 hover:border-indigo-500 transition"
                            />
                        </button>
                    );
                })}
            </div>

            {preview && (
                <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={() => setPreview(null)}>
                    <img src={preview} alt="Evidence" className="max-w-full max-h-[90vh] object-contain rounded-xl" />
                </div>
            )}
        </>
    );
};

export default EvidenceGallery;
