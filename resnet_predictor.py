import tensorflow as tf
from tensorflow.keras.applications.resnet50 import ResNet50, preprocess_input, decode_predictions
from tensorflow.keras.preprocessing import image
import numpy as np
import sys

# 1. Load the pre-trained ResNet-50 model
# The `weights='imagenet'` argument loads the model pre-trained on the ImageNet dataset.
model = ResNet50(weights='imagenet')

# 2. Function to predict the image content
def predict_image(image_path):
    # Load the image and resize it to 224x224 pixels, as required by ResNet
    img = image.load_img(image_path, target_size=(224, 224))
    
    # Convert the image to a numpy array
    x = image.img_to_array(img)
    
    # Add an extra dimension to the array to create a batch of size 1
    x = np.expand_dims(x, axis=0)
    
    # Preprocess the image for the ResNet model
    x = preprocess_input(x)     
    
    # Make a prediction
    predictions = model.predict(x)
    
    # Decode the top 3 predictions to get human-readable labels
    decoded_predictions = decode_predictions(predictions, top=3)[0]
    
    return decoded_predictions

# 3. Main execution block
if __name__ == '__main__':
    # Get the image path from the command-line arguments
    if len(sys.argv) > 1:
        image_file = sys.argv[1]
        try:
            # Get predictions
            predictions = predict_image(image_file)
            
            # Print the predictions as a simple, machine-readable string
            # e.g., "mountain_bike:92.4; road_bike:5.1; bicycle-built-for-two:2.5"
            output_string = "; ".join([f"{label}:{score * 100:.1f}" for (imagenet_id, label, score) in predictions])
            print(output_string)
            
        except Exception as e:
            print(f"Error: {e}", file=sys.stderr)
            sys.exit(1)
    else:
        print("Usage: python classify_image.py <image_path>", file=sys.stderr)
        sys.exit(1)