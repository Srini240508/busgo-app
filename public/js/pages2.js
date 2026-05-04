// ─── CROWD REPORT PAGE ───
Pages.CrowdReport = {
  async render({ id }) {
    return `
      ${renderHeader('Report Crowd', true, `/bus/${id}`)}
      <main class="flex-1 overflow-y-auto px-6 py-6 pb-32 bg-[#F8FAFB]" id="crowd-report">
        <h2 class="text-xl font-bold text-gray-900 mb-2">How crowded is the bus?</h2>
        <p class="text-sm text-gray-500 mb-8">Your report helps other commuters plan their journey.</p>
        
        <div class="space-y-4">
          <label class="flex items-center p-5 bg-white border-2 border-transparent rounded-2xl cursor-pointer hover:border-[#00BFA5] focus-within:border-[#00BFA5] transition-colors shadow-sm">
            <input type="radio" name="crowd" value="empty" class="w-5 h-5 text-[#00BFA5] focus:ring-[#00BFA5]">
            <div class="ml-4 flex-1">
              <div class="flex items-center gap-2">
                ${icon('lucide:users', 'text-[#00BFA5] text-xl')}
                <span class="font-bold text-gray-900 text-lg">Empty / Comfortable</span>
              </div>
              <p class="text-xs text-gray-500 mt-1">Plenty of seats available</p>
            </div>
          </label>
          
          <label class="flex items-center p-5 bg-white border-2 border-transparent rounded-2xl cursor-pointer hover:border-amber-500 focus-within:border-amber-500 transition-colors shadow-sm">
            <input type="radio" name="crowd" value="moderate" class="w-5 h-5 text-amber-500 focus:ring-amber-500">
            <div class="ml-4 flex-1">
              <div class="flex items-center gap-2">
                ${icon('lucide:users', 'text-amber-500 text-xl')}
                <span class="font-bold text-gray-900 text-lg">Moderate</span>
              </div>
              <p class="text-xs text-gray-500 mt-1">Few seats, mostly standing room</p>
            </div>
          </label>
          
          <label class="flex items-center p-5 bg-white border-2 border-transparent rounded-2xl cursor-pointer hover:border-rose-500 focus-within:border-rose-500 transition-colors shadow-sm">
            <input type="radio" name="crowd" value="crowded" class="w-5 h-5 text-rose-500 focus:ring-rose-500">
            <div class="ml-4 flex-1">
              <div class="flex items-center gap-2">
                ${icon('lucide:alert-triangle', 'text-rose-500 text-xl')}
                <span class="font-bold text-gray-900 text-lg">Crowded</span>
              </div>
              <p class="text-xs text-gray-500 mt-1">Completely full, hard to board</p>
            </div>
          </label>
        </div>

        <button id="submit-report-btn" class="w-full mt-10 py-4 bg-[#00BFA5] text-white font-bold rounded-xl shadow-lg shadow-[#00BFA5]/20 active:scale-95 transition-transform">
          SUBMIT REPORT
        </button>
      </main>
    `;
  },
  afterRender({ id }) {
    document.getElementById('submit-report-btn').addEventListener('click', async () => {
      const selected = document.querySelector('input[name="crowd"]:checked');
      if (!selected) return showToast('Please select a crowd level');
      
      try {
        const res = await API.post('/buses/crowd-report', { busId: id, status: selected.value });
        if (res.error) return showToast(res.error);
        
        showToast('Thanks for your report! 🙏');
        navigate(`/bus/${id}`);
      } catch (err) {
        showToast('Failed to submit report');
      }
    });
  }
};
