require "date"
require "uri"
require "yaml"

FALLBACK_IMAGES = %w[/assets/site-preview.png /assets/preview.png].freeze

def post_metadata(post)
  front_matter = File.read(post).match(/\A---[ \t]*\r?\n(.*?)^---[ \t]*\r?$/m)
  return {} unless front_matter

  YAML.safe_load(front_matter[1], permitted_classes: [Date, Time]) || {}
end

def preview_problem(image, site_url, root)
  return "add a custom image in the front matter" unless image.is_a?(String) && !image.strip.empty?

  image_url = URI.join(site_url, image)
  return "image must have an HTTP or HTTPS URL" unless image_url.is_a?(URI::HTTP) && image_url.host
  return unless image_url.host.casecmp?(site_url.host)

  path = File.expand_path(URI::DEFAULT_PARSER.unescape(image_url.path).sub(%r{\A/+}, ""), root)
  return "image must point to a site asset" unless path.start_with?(root + "/")
  return "use a custom image instead of #{image_url.path}" if FALLBACK_IMAGES.include?(path.delete_prefix(root))
  return "image file does not exist: #{image}" unless File.file?(path)

  mime_type = IO.popen(["file", "--brief", "--mime-type", "--", path], &:read).strip
  return "file is not an image: #{image}" unless mime_type.start_with?("image/")
rescue URI::Error, ArgumentError
  "invalid image URL: #{image}"
end

root = File.expand_path("..", __dir__)
site_url = URI.parse(YAML.safe_load_file(File.join(root, "_config.yml")).fetch("url"))

problems = Dir.chdir(root) do
  Dir.glob("_posts/**/*").filter_map do |post|
    next unless File.file?(post) && File.basename(post).match?(/\A\d{4}-\d{2}-\d{2}-.+\.[^.]+\z/)

    metadata = post_metadata(post)
    next if metadata["published"] == false

    problem = preview_problem(metadata["image"], site_url, root)
    "#{post}: #{problem}" if problem
  end
end

abort problems.join("\n") unless problems.empty?
puts "All published posts have a custom preview image."
