import { ChartConfiguration, ChartData, ChartOptions, ChartType } from 'chart.js';

/**
 * Utility functions for chart configuration
 */

/**
 * Creates default chart options with proper typing
 * @param textColor - The color to use for text in the chart
 * @returns ChartOptions object with default configuration
 */
export function createDefaultChartOptions(textColor: string = '#DBDFFE'): ChartOptions {
  return {
    responsive: true,
    plugins: {
      title: {
        display: true,
        text: 'Chart Title',
        color: textColor,
      },
      legend: {
        labels: {
          color: textColor,
        }
      },
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
      }
    },
    scales: {
      x: {
        ticks: {
          color: textColor,
        },
        grid: {
          color: 'rgba(255, 255, 255, 0.1)',
        }
      },
      y: {
        ticks: {
          color: textColor,
        },
        grid: {
          color: 'rgba(255, 255, 255, 0.1)',
        },
        beginAtZero: true,
      },
    },
  };
}

/**
 * Adjusts chart options for rotated labels
 * @param options - The existing chart options
 * @param textColor - The color to use for text in the chart
 * @returns Updated chart options with proper typing
 */
export function setRotatedLabels(options: ChartOptions, textColor: string = '#DBDFFE'): ChartOptions {
  const updatedOptions = { ...options };
  
  if (!updatedOptions.scales) {
    updatedOptions.scales = {};
  }
  
  if (!updatedOptions.scales.x) {
    updatedOptions.scales.x = {};
  }
  
  if (!updatedOptions.scales.x.ticks) {
    updatedOptions.scales.x.ticks = {};
  }
  
  // Set ticks properties with proper typing
  const ticks = updatedOptions.scales.x.ticks;
  ticks.color = textColor;
  
  // Add rotation in a type-safe way
  // Using type assertion to add additional properties safely
  const extendedTicks = ticks as any;
  extendedTicks.autoSkip = true;
  extendedTicks.autoSkipPadding = 15;
  extendedTicks.maxRotation = 45;
  extendedTicks.minRotation = 45;
  
  return updatedOptions;
}

/**
 * Generates a random color with specified opacity
 * @param opacity - The opacity value (0-1)
 * @returns A CSS rgba color string
 */
export function getRandomColor(opacity: number = 1): string {
  const r = Math.floor(Math.random() * 255);
  const g = Math.floor(Math.random() * 255);
  const b = Math.floor(Math.random() * 255);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/**
 * Creates a properly typed dataset for a chart
 * @param label - The dataset label
 * @param data - The data array
 * @param chartType - The type of chart
 * @returns A properly typed dataset
 */
export function createDataset(label: string, data: number[], chartType: ChartType = 'bar'): any {
  const dataset: any = {
    label,
    data,
  };
  
  // Add type-specific styling
  if (chartType === 'bar' || chartType === 'line') {
    const backgroundColor = getRandomColor(0.2);
    const borderColor = getRandomColor(1);
    
    dataset.backgroundColor = backgroundColor;
    dataset.borderColor = borderColor;
    dataset.borderWidth = 1;
  }
  
  return dataset;
}