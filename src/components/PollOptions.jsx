import { useState } from 'react';
import { Plus, X, Upload } from 'lucide-react';

export default function PollOptions({ options, onChange, disabled }) {
  const [optionCount, setOptionCount] = useState(options.length);

  const addOption = () => {
    if (optionCount >= 10) return;
    onChange([...options, { id: Date.now(), text: '', image: null }]);
    setOptionCount(optionCount + 1);
  };

  const removeOption = (index) => {
    if (options.length <= 2) return;
    const newOptions = [...options];
    newOptions.splice(index, 1);
    onChange(newOptions);
    setOptionCount(optionCount - 1);
  };

  const updateOption = (index, field, value) => {
    const newOptions = [...options];
    newOptions[index][field] = value;
    onChange(newOptions);
  };

  return (
    <div className="space-y-3">
      {options.map((option, index) => (
        <div key={option.id} className="relative">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={option.text}
              onChange={(e) => updateOption(index, 'text', e.target.value)}
              placeholder={`Option ${index + 1}`}
              className="flex-1 p-3 border border-zinc-200 rounded-xl text-sm focus:ring-2 focus:ring-[#0f294a] focus:border-transparent"
              disabled={disabled}
            />
            {options.length > 2 && (
              <button
                type="button"
                onClick={() => removeOption(index)}
                className="p-2.5 text-zinc-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                disabled={disabled}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="mt-2 flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-zinc-100 text-zinc-700 rounded-lg cursor-pointer hover:bg-zinc-200 transition-colors">
              <Upload className="h-3.5 w-3.5" />
              Upload Image
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  if (e.target.files[0]) {
                    updateOption(index, 'image', e.target.files[0]);
                  }
                }}
                className="hidden"
                disabled={disabled}
              />
            </label>
            {option.image && (
              <span className="text-xs text-zinc-500 truncate max-w-[120px]">
                {option.image.name || 'Image'}
              </span>
            )}
          </div>
        </div>
      ))}
      {optionCount < 10 && (
        <button
          type="button"
          onClick={addOption}
          disabled={disabled}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0f294a] bg-[#0f294a]/5 hover:bg-[#0f294a]/10 border border-[#0f294a]/15 rounded-xl transition-colors disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Option
        </button>
      )}
    </div>
  );
}