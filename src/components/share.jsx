const ShareWidget = ({ recipe }) => {
  const currentUrl = window.location.href;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(currentUrl);
      alert("Link copied to clipboard!");
    } catch (err) {
      alert("Failed to copy link!");
    }
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    printWindow.document.write(`
            <html>
                <head>
                    <title>${recipe.recipeTitle}</title>
                    <style>
                        body { font-family: Arial, sans-serif; }
                        h1 { font-size: 2em; }
                        h2 { font-size: 1.5em; }
                        p { font-size: 1em; }
                        img { max-width: 20%; max-height: 25%; }
                    </style>
                </head>
                <body>
                    <h1>${recipe.recipeTitle}</h1>
                    <img src="${recipe.recipeImage?.fields.file.url}" alt="" />
                    ${recipe.recipeDescription?.content
                      .map((item) => `<p>${item.content[0].value}</p>`)
                      .join("")}
                    <h2>Ingredients</h2>
                    <ul>
                    ${recipe.recipeIngredients
                      ?.map((ingredient) => `<li>${ingredient}</li>`)
                      .join("")}
                    </ul>
                    <h2>Instructions</h2>
                    <ol>
                    ${recipe.recipeInstructions
                      ?.map((instruction) => `<li>${instruction}</li>`)
                      .join("")}
                    </ol>
                </body>
            </html>
        `);
    printWindow.document.close();
    printWindow.print();
    printWindow.close();
  };

  return (
    <div className="flex items-center gap-2">
      <button onClick={handlePrint} aria-label="Print recipe" title="Print recipe" className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-chestnut/60 bg-white text-stone-700 hover:text-rustic hover:bg-chestnut/20 transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" />
        </svg>
      </button>
      <button onClick={handleCopyLink} aria-label="Copy link" title="Copy link" className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-chestnut/60 bg-white text-stone-700 hover:text-rustic hover:bg-chestnut/20 transition-colors">
        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
      </button>
    </div>
  );
};

export default ShareWidget;
